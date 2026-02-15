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
  formatCost,
  formatLatency,
  formatTokens,
} from "../output.js";
import { pickObservation } from "../picker.js";
import type { Observation, PaginatedResponse, ObservationType } from "../types.js";

export function registerObservationsCommands(program: Command): void {
  const observations = program
    .command("observations")
    .alias("obs")
    .description("Query and inspect observations (generations, spans, events)");

  observations
    .command("list")
    .description("List observations with optional filters")
    .option("--trace-id <id>", "Filter by trace ID")
    .option("--name <name>", "Filter by observation name")
    .option("--type <type>", "Filter by type (GENERATION, SPAN, EVENT)")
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
          traceId: opts.traceId,
          name: opts.name,
          type: opts.type as ObservationType | undefined,
          fromStartTime: time.fromTimestamp,
          toStartTime: time.toTimestamp,
        };

        const data = await get<PaginatedResponse<Observation>>("/observations", {
          params,
        });

        if (isJsonMode()) {
          json(data);
          return;
        }

        heading(
          `Observations (${data.meta.totalItems} total, page ${data.meta.page}/${data.meta.totalPages})`
        );

        const rows = data.data.map((o) => [
          o.id,
          o.type,
          o.name ?? "(unnamed)",
          o.model ?? "—",
          formatLatency(o.latency),
          formatTokens(o.totalTokens),
          formatCost(o.calculatedTotalCost),
          o.traceId,
        ]);

        table(
          ["ID", "Type", "Name", "Model", "Latency", "Tokens", "Cost", "Trace"],
          rows
        );
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  observations
    .command("get [observationId]")
    .description("Get full observation details (interactive picker if omitted)")
    .action(async (rawId: string | undefined) => {
      try {
        const observationId = await pickObservation(rawId);
        const obs = await get<Observation>(`/observations/${observationId}`);

        if (isJsonMode()) {
          json(obs);
          return;
        }

        heading("Observation Details");
        keyValue([
          ["ID", obs.id],
          ["Type", obs.type],
          ["Name", obs.name ?? "(unnamed)"],
          ["Trace", obs.traceId],
          ["Model", obs.model ?? "—"],
          ["Level", obs.level],
          ["Start", obs.startTime],
          ["End", obs.endTime ?? "—"],
          ["Latency", formatLatency(obs.latency)],
          ["TTFT", formatLatency(obs.timeToFirstToken)],
          ["Input Tokens", formatTokens(obs.usage?.input ?? obs.promptTokens)],
          ["Output Tokens", formatTokens(obs.usage?.output ?? obs.completionTokens)],
          ["Total Tokens", formatTokens(obs.totalTokens)],
          ["Input Cost", formatCost(obs.calculatedInputCost)],
          ["Output Cost", formatCost(obs.calculatedOutputCost)],
          ["Total Cost", formatCost(obs.calculatedTotalCost)],
          ["Parent", obs.parentObservationId ?? "—"],
        ]);

        if (obs.input) {
          heading("Input");
          console.log(JSON.stringify(obs.input, null, 2));
        }

        if (obs.output) {
          heading("Output");
          console.log(JSON.stringify(obs.output, null, 2));
        }

        if (obs.statusMessage) {
          heading("Status Message");
          console.log(obs.statusMessage);
        }
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  // Alias: `lfc generations list` = `lfc observations list --type GENERATION`
  const generations = program
    .command("generations")
    .alias("gen")
    .description("Shortcut for observations filtered to GENERATION type");

  generations
    .command("list")
    .description("List generations (alias for observations list --type GENERATION)")
    .option("--trace-id <id>", "Filter by trace ID")
    .option("--name <name>", "Filter by observation name")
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
          traceId: opts.traceId,
          name: opts.name,
          type: "GENERATION",
          fromStartTime: time.fromTimestamp,
          toStartTime: time.toTimestamp,
        };

        const data = await get<PaginatedResponse<Observation>>("/observations", {
          params,
        });

        if (isJsonMode()) {
          json(data);
          return;
        }

        heading(
          `Generations (${data.meta.totalItems} total, page ${data.meta.page}/${data.meta.totalPages})`
        );

        const rows = data.data.map((o) => [
          o.id,
          o.name ?? "(unnamed)",
          o.model ?? "—",
          formatLatency(o.latency),
          formatTokens(o.totalTokens),
          formatCost(o.calculatedTotalCost),
          o.traceId,
        ]);

        table(["ID", "Name", "Model", "Latency", "Tokens", "Cost", "Trace"], rows);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });
}
