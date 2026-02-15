import type { Command } from "commander";
import { get, post } from "../client.js";
import {
  heading,
  table,
  keyValue,
  json,
  isJsonMode,
  error,
  success,
} from "../output.js";
import type { Score, PaginatedResponse, CreateScoreRequest, ScoreSource } from "../types.js";

export function registerScoresCommands(program: Command): void {
  const scores = program
    .command("scores")
    .description("Query and create scores");

  scores
    .command("list")
    .description("List scores with optional filters")
    .option("--trace-id <id>", "Filter by trace ID")
    .option("--name <name>", "Filter by score name")
    .option("--source <source>", "Filter by source (API, ANNOTATION, EVAL)")
    .option("--limit <n>", "Max results", "20")
    .option("--page <n>", "Page number")
    .action(async (opts) => {
      try {
        const params: Record<string, string | number | boolean | undefined> = {
          limit: parseInt(opts.limit),
          page: opts.page ? parseInt(opts.page) : undefined,
          name: opts.name,
          source: opts.source as ScoreSource | undefined,
        };

        // The Langfuse API doesn't have a direct traceId filter on /scores,
        // but we can use userId or other params. For trace-specific scores,
        // we'll pass it if the API supports it.
        if (opts.traceId) {
          // Langfuse v2 API might support this as a query param
          (params as Record<string, string | number | boolean | undefined>).traceId = opts.traceId;
        }

        const data = await get<PaginatedResponse<Score>>("/scores", { params });

        if (isJsonMode()) {
          json(data);
          return;
        }

        heading(`Scores (${data.meta.totalItems} total, page ${data.meta.page}/${data.meta.totalPages})`);

        const rows = data.data.map((s) => [
          s.id.slice(0, 12),
          s.name,
          String(s.value),
          s.source,
          s.traceId.slice(0, 12),
          s.observationId?.slice(0, 12) ?? "—",
          s.comment?.slice(0, 30) ?? "—",
        ]);

        table(["ID", "Name", "Value", "Source", "Trace", "Observation", "Comment"], rows);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  scores
    .command("create")
    .description("Create a new score for a trace")
    .requiredOption("--trace-id <id>", "Trace ID to score")
    .requiredOption("--name <name>", "Score name")
    .requiredOption("--value <value>", "Score value (numeric)")
    .option("--observation-id <id>", "Observation ID (optional)")
    .option("--comment <text>", "Comment (optional)")
    .action(async (opts) => {
      try {
        const body: CreateScoreRequest = {
          traceId: opts.traceId,
          name: opts.name,
          value: parseFloat(opts.value),
        };
        if (opts.observationId) body.observationId = opts.observationId;
        if (opts.comment) body.comment = opts.comment;

        const result = await post<Score>("/scores", body);

        if (isJsonMode()) {
          json(result);
          return;
        }

        success(`Score created: ${result.id}`);
        keyValue([
          ["ID", result.id],
          ["Name", result.name],
          ["Value", String(result.value)],
          ["Trace", result.traceId],
          ["Source", result.source],
        ]);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });
}
