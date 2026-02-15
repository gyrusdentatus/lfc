import type { Command } from "commander";
import { get } from "../client.js";
import { resolveTimeRange } from "../time.js";
import {
  heading,
  table,
  json,
  isJsonMode,
  error,
  formatCost,
  formatTokens,
} from "../output.js";
import type { DailyMetrics, PaginatedResponse } from "../types.js";

export function registerMetricsCommands(program: Command): void {
  const metrics = program
    .command("metrics")
    .description("View usage metrics and statistics");

  metrics
    .command("daily")
    .description("Show daily usage metrics")
    .option("--last <duration>", "Time window (e.g. 7d, 30d)")
    .option("--from <date>", "Start date (ISO)")
    .option("--to <date>", "End date (ISO)")
    .option("--trace-name <name>", "Filter by trace name")
    .option("--tag <tag>", "Filter by tag")
    .option("--limit <n>", "Max results", "30")
    .option("--page <n>", "Page number")
    .action(async (opts) => {
      try {
        const time = resolveTimeRange(opts);
        const params: Record<string, string | number | boolean | undefined> = {
          limit: parseInt(opts.limit),
          page: opts.page ? parseInt(opts.page) : undefined,
          traceName: opts.traceName,
          tags: opts.tag,
          fromTimestamp: time.fromTimestamp,
          toTimestamp: time.toTimestamp,
        };

        const data = await get<PaginatedResponse<DailyMetrics>>(
          "/metrics/daily",
          { params }
        );

        if (isJsonMode()) {
          json(data);
          return;
        }

        heading(
          `Daily Metrics (${data.meta.totalItems} days, page ${data.meta.page}/${data.meta.totalPages})`
        );

        const rows = data.data.map((m) => {
          const totalTokens = m.usage.reduce(
            (sum, u) => sum + (u.totalUsage ?? 0),
            0
          );
          return [
            m.date,
            String(m.countTraces),
            String(m.countObservations),
            formatCost(m.totalCost),
            formatTokens(totalTokens),
          ];
        });

        table(["Date", "Traces", "Observations", "Cost", "Tokens"], rows);

        // Summary totals
        if (data.data.length > 1) {
          const totals = data.data.reduce(
            (acc, m) => {
              acc.traces += m.countTraces;
              acc.observations += m.countObservations;
              acc.cost += m.totalCost;
              acc.tokens += m.usage.reduce(
                (sum, u) => sum + (u.totalUsage ?? 0),
                0
              );
              return acc;
            },
            { traces: 0, observations: 0, cost: 0, tokens: 0 }
          );

          console.log();
          console.log(
            `  Totals: ${totals.traces} traces, ${totals.observations} observations, ${formatCost(totals.cost)}, ${formatTokens(totals.tokens)} tokens`
          );
        }
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });
}
