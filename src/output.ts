// ANSI color codes — no chalk needed
const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const DIM = "\x1b[2m";
const RED = "\x1b[31m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const BLUE = "\x1b[34m";
const CYAN = "\x1b[36m";

let jsonMode = false;

export function setJsonMode(enabled: boolean): void {
  jsonMode = enabled;
}

export function isJsonMode(): boolean {
  return jsonMode;
}

export function success(msg: string): void {
  if (jsonMode) return;
  console.log(`${GREEN}✓${RESET} ${msg}`);
}

export function error(msg: string): void {
  if (jsonMode) {
    console.error(JSON.stringify({ error: msg }));
  } else {
    console.error(`${RED}✗${RESET} ${msg}`);
  }
}

export function warn(msg: string): void {
  if (jsonMode) return;
  console.log(`${YELLOW}⚠${RESET} ${msg}`);
}

export function info(msg: string): void {
  if (jsonMode) return;
  console.log(`${BLUE}ℹ${RESET} ${msg}`);
}

export function dim(msg: string): void {
  if (jsonMode) return;
  console.log(`${DIM}${msg}${RESET}`);
}

export function heading(msg: string): void {
  if (jsonMode) return;
  console.log(`\n${BOLD}${CYAN}${msg}${RESET}`);
}

export function json(data: unknown): void {
  console.log(JSON.stringify(data, null, 2));
}

export function table(headers: string[], rows: string[][]): void {
  if (jsonMode) {
    const objects = rows.map((row) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = row[i] ?? "";
      });
      return obj;
    });
    console.log(JSON.stringify(objects, null, 2));
    return;
  }

  if (rows.length === 0) {
    dim("  No results.");
    return;
  }

  // Calculate column widths
  const widths = headers.map((h, i) =>
    Math.max(h.length, ...rows.map((r) => stripAnsi(r[i] ?? "").length))
  );

  // Header
  const headerLine = headers
    .map((h, i) => `${BOLD}${h.padEnd(widths[i])}${RESET}`)
    .join("  ");
  console.log(headerLine);

  // Separator
  const sep = widths.map((w) => "─".repeat(w)).join("──");
  console.log(`${DIM}${sep}${RESET}`);

  // Rows
  for (const row of rows) {
    const line = row
      .map((cell, i) => {
        const stripped = stripAnsi(cell ?? "");
        const padding = widths[i] - stripped.length;
        return (cell ?? "") + " ".repeat(Math.max(0, padding));
      })
      .join("  ");
    console.log(line);
  }
}

export function keyValue(pairs: [string, string][]): void {
  if (jsonMode) {
    const obj: Record<string, string> = {};
    for (const [k, v] of pairs) {
      obj[k] = v;
    }
    console.log(JSON.stringify(obj, null, 2));
    return;
  }

  const maxKey = Math.max(...pairs.map(([k]) => k.length));
  for (const [key, value] of pairs) {
    console.log(`  ${DIM}${key.padEnd(maxKey)}${RESET}  ${value}`);
  }
}

// Langfuse-specific formatting helpers

export function formatCost(n: number | null | undefined): string {
  if (n == null || n === 0) return `${DIM}—${RESET}`;
  return `$${n.toFixed(4)}`;
}

export function formatLatency(seconds: number | null | undefined): string {
  if (seconds == null) return `${DIM}—${RESET}`;
  if (seconds < 1) return `${Math.round(seconds * 1000)}ms`;
  return `${seconds.toFixed(2)}s`;
}

export function formatTokens(n: number | null | undefined): string {
  if (n == null || n === 0) return `${DIM}—${RESET}`;
  return n.toLocaleString("en-US");
}

function stripAnsi(str: string): string {
  return str.replace(/\x1b\[[0-9;]*m/g, "");
}
