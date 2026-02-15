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
  formatCost,
  formatLatency,
  formatTokens,
} from "../output.js";
import { pickTrace } from "../picker.js";
import type { Trace, PaginatedResponse, Observation } from "../types.js";

export function registerTracesCommands(program: Command): void {
  const traces = program
    .command("traces")
    .description("Query and inspect traces");

  traces
    .command("list")
    .description("List traces with optional filters")
    .option("--name <name>", "Filter by trace name")
    .option("--session-id <id>", "Filter by session ID")
    .option("--user-id <id>", "Filter by user ID")
    .option("--tag <tag>", "Filter by tag")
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
          name: opts.name,
          sessionId: opts.sessionId,
          userId: opts.userId,
          tags: opts.tag,
          fromTimestamp: time.fromTimestamp,
          toTimestamp: time.toTimestamp,
        };

        const data = await get<PaginatedResponse<Trace>>("/traces", { params });

        if (isJsonMode()) {
          json(data);
          return;
        }

        heading(`Traces (${data.meta.totalItems} total, page ${data.meta.page}/${data.meta.totalPages})`);

        const rows = data.data.map((t) => [
          t.id,
          t.name ?? "(unnamed)",
          t.sessionId ?? "—",
          formatLatency(t.latency),
          formatCost(t.totalCost),
          t.tags.length > 0 ? t.tags.join(", ") : "—",
        ]);

        table(["ID", "Name", "Session", "Latency", "Cost", "Tags"], rows);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  traces
    .command("get [traceId]")
    .description("Get full trace details with observations (interactive picker if omitted)")
    .action(async (rawId: string | undefined) => {
      try {
        const traceId = await pickTrace(rawId);
        const trace = await get<Trace>(`/traces/${traceId}`);

        if (isJsonMode()) {
          json(trace);
          return;
        }

        heading("Trace Details");
        keyValue([
          ["ID", trace.id],
          ["Name", trace.name ?? "(unnamed)"],
          ["Session", trace.sessionId ?? "—"],
          ["User", trace.userId ?? "—"],
          ["Timestamp", trace.timestamp],
          ["Latency", formatLatency(trace.latency)],
          ["Cost", formatCost(trace.totalCost)],
          ["Tags", trace.tags.length > 0 ? trace.tags.join(", ") : "—"],
          ["Release", trace.release ?? "—"],
          ["Version", trace.version ?? "—"],
        ]);

        if (trace.input) {
          heading("Input");
          console.log(JSON.stringify(trace.input, null, 2));
        }

        if (trace.output) {
          heading("Output");
          console.log(JSON.stringify(trace.output, null, 2));
        }

        // Fetch observations for this trace
        if (trace.observations.length > 0) {
          const obsData = await get<PaginatedResponse<Observation>>(
            "/observations",
            { params: { traceId: trace.id, limit: 50 } }
          );

          heading(`Observations (${obsData.data.length})`);
          const obsRows = obsData.data.map((o) => [
            o.type,
            o.name ?? "(unnamed)",
            o.model ?? "—",
            formatLatency(o.latency),
            formatTokens(o.totalTokens),
            formatCost(o.calculatedTotalCost),
          ]);
          table(["Type", "Name", "Model", "Latency", "Tokens", "Cost"], obsRows);
        }
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });
}
