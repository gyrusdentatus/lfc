/**
 * Interactive ID picker — shows numbered list, reads user's choice from stdin.
 * Resolvers fetch recent items and present them for selection when an ID is omitted.
 */
import { get } from "./client.js";
import { info, isJsonMode } from "./output.js";
import { formatCost, formatLatency } from "./output.js";
import type {
  Trace,
  Session,
  Observation,
  Score,
  PaginatedResponse,
} from "./types.js";
import { createInterface } from "readline";

// ── ANSI ──────────────────────────────────────────────────
const DIM = "\x1b[2m";
const RESET = "\x1b[0m";
const CYAN = "\x1b[36m";
const BOLD = "\x1b[1m";

// ── Core ──────────────────────────────────────────────────

interface DisplayItem {
  label: string;
  id: string;
}

/**
 * Show a numbered list on stderr, read user's pick from stdin.
 * Returns the selected item's id.
 */
export async function askChoice(
  items: DisplayItem[],
  prompt = "Pick one"
): Promise<string> {
  if (isJsonMode()) {
    throw new Error("ID required in --json mode (no interactive prompt)");
  }

  if (items.length === 0) {
    throw new Error("No items found");
  }

  if (items.length === 1) {
    info(`Using ${items[0].id}`);
    return items[0].id;
  }

  const padding = String(items.length).length;
  process.stderr.write(`\n  ${BOLD}${prompt}:${RESET}\n`);
  for (let i = 0; i < items.length; i++) {
    const num = String(i + 1).padStart(padding);
    process.stderr.write(`  ${CYAN}${num})${RESET} ${items[i].label}\n`);
  }

  const chosen = await readNumber(items.length);
  const selected = items[chosen - 1];
  info(`Using ${selected.id}`);
  return selected.id;
}

async function readNumber(max: number): Promise<number> {
  const rl = createInterface({ input: process.stdin, output: process.stderr });

  const ask = (): Promise<number> =>
    new Promise((resolve, reject) => {
      rl.question(`  ${DIM}>${RESET} `, (answer) => {
        const n = parseInt(answer.trim(), 10);
        if (n >= 1 && n <= max) {
          rl.close();
          resolve(n);
        } else {
          process.stderr.write(`  Invalid choice. Enter 1-${max}.\n`);
          rl.question(`  ${DIM}>${RESET} `, (answer2) => {
            rl.close();
            const n2 = parseInt(answer2.trim(), 10);
            if (n2 >= 1 && n2 <= max) {
              resolve(n2);
            } else {
              reject(new Error(`Invalid selection: ${answer2.trim()}`));
            }
          });
        }
      });
    });

  return ask();
}

// ── Resolvers ─────────────────────────────────────────────

export async function pickTrace(id?: string): Promise<string> {
  if (id) return id;

  const data = await get<PaginatedResponse<Trace>>("/traces", {
    params: { limit: 10 },
  });

  const items: DisplayItem[] = data.data.map((t) => ({
    id: t.id,
    label: [
      `${DIM}${t.id}${RESET}`,
      t.name ?? "(unnamed)",
      formatLatency(t.latency),
      formatCost(t.totalCost),
      t.tags.length > 0 ? t.tags.join(", ") : "",
    ]
      .filter(Boolean)
      .join("  "),
  }));

  return askChoice(items, "Pick a trace");
}

export async function pickSession(id?: string): Promise<string> {
  if (id) return id;

  const data = await get<PaginatedResponse<Session>>("/sessions", {
    params: { limit: 10 },
  });

  const items: DisplayItem[] = data.data.map((s) => ({
    id: s.id,
    label: [
      `${DIM}${s.id}${RESET}`,
      `${s.traces?.length ?? 0} traces`,
      DIM + new Date(s.createdAt).toLocaleDateString() + RESET,
    ].join("  "),
  }));

  return askChoice(items, "Pick a session");
}

export async function pickObservation(id?: string, traceId?: string): Promise<string> {
  if (id) return id;

  const params: Record<string, string | number | boolean | undefined> = { limit: 10 };
  if (traceId) params.traceId = traceId;

  const data = await get<PaginatedResponse<Observation>>("/observations", { params });

  const items: DisplayItem[] = data.data.map((o) => ({
    id: o.id,
    label: [
      `${DIM}${o.id}${RESET}`,
      o.type,
      o.name ?? "(unnamed)",
      o.model ?? "",
      formatLatency(o.latency),
      formatCost(o.calculatedTotalCost),
    ]
      .filter(Boolean)
      .join("  "),
  }));

  return askChoice(items, "Pick an observation");
}

export async function pickScore(id?: string): Promise<string> {
  if (id) return id;

  const data = await get<PaginatedResponse<Score>>("/scores", {
    params: { limit: 10 },
  });

  const items: DisplayItem[] = data.data.map((s) => ({
    id: s.id,
    label: [
      `${DIM}${s.id}${RESET}`,
      s.name,
      String(s.value),
      s.source,
      `trace:${s.traceId.slice(0, 12)}`,
    ].join("  "),
  }));

  return askChoice(items, "Pick a score");
}
