import type { Command } from "commander";
import { get } from "../client.js";
import { resolveTimeRange } from "../time.js";
import {
  heading,
  table,
  keyValue,
  json,
  isJsonMode,
  error,
  dim,
} from "../output.js";
import { pickSession } from "../picker.js";
import type { Session, PaginatedResponse } from "../types.js";

export function registerSessionsCommands(program: Command): void {
  const sessions = program
    .command("sessions")
    .description("Query and inspect sessions");

  sessions
    .command("list")
    .description("List sessions")
    .option("--last <duration>", "Time window (e.g. 1h, 24h, 7d)")
    .option("--from <datetime>", "Start time (ISO)")
    .option("--to <datetime>", "End time (ISO)")
    .option("--limit <n>", "Max results", "20")
    .option("--page <n>", "Page number")
    .action(async (opts) => {
      try {
        const time = resolveTimeRange(opts);
        const params: Record<string, string | number | boolean | undefined> = {
          limit: parseInt(opts.limit),
          page: opts.page ? parseInt(opts.page) : undefined,
          fromTimestamp: time.fromTimestamp,
          toTimestamp: time.toTimestamp,
        };

        const data = await get<PaginatedResponse<Session>>("/sessions", { params });

        if (isJsonMode()) {
          json(data);
          return;
        }

        heading(`Sessions (${data.meta.totalItems} total, page ${data.meta.page}/${data.meta.totalPages})`);

        const rows = data.data.map((s) => {
          const traceCount = s.traces?.length ?? 0;
          return [
            s.id,
            new Date(s.createdAt).toLocaleString(),
            String(traceCount),
          ];
        });

        table(["Session ID", "Created", "Traces"], rows);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  sessions
    .command("get [sessionId]")
    .description("Get session details with all traces (interactive picker if omitted)")
    .action(async (rawId: string | undefined) => {
      try {
        const sessionId = await pickSession(rawId);
        const session = await get<Session>(`/sessions/${sessionId}`);

        if (isJsonMode()) {
          json(session);
          return;
        }

        heading("Session Details");
        keyValue([
          ["ID", session.id],
          ["Created", new Date(session.createdAt).toLocaleString()],
          ["Project", session.projectId],
          ["Traces", String(session.traces?.length ?? 0)],
        ]);

        if (session.traces && session.traces.length > 0) {
          heading("Traces in Session");
          const rows = session.traces.map((t) => [
            t.id,
            t.name ?? "(unnamed)",
            t.userId ?? "—",
            new Date(t.timestamp).toLocaleString(),
            t.tags.length > 0 ? t.tags.join(", ") : "—",
          ]);
          table(["ID", "Name", "User", "Timestamp", "Tags"], rows);
        }
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });
}
