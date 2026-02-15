import type { Command } from "commander";
import { get, post, patch } from "../client.js";
import {
  heading,
  table,
  keyValue,
  json,
  isJsonMode,
  error,
  success,
} from "../output.js";
import type {
  ScoreConfig,
  CreateScoreConfigRequest,
  ScoreDataType,
  PaginatedResponse,
} from "../types.js";

export function registerScoreConfigsCommands(program: Command): void {
  const scoreConfigs = program
    .command("score-configs")
    .description("Manage score configuration definitions");

  scoreConfigs
    .command("list")
    .description("List score configs")
    .option("--limit <n>", "Max results", "20")
    .option("--page <n>", "Page number")
    .action(async (opts) => {
      try {
        const params: Record<string, string | number | boolean | undefined> = {
          limit: parseInt(opts.limit),
          page: opts.page ? parseInt(opts.page) : undefined,
        };

        const data = await get<PaginatedResponse<ScoreConfig>>("/score-configs", { params });

        if (isJsonMode()) {
          json(data);
          return;
        }

        heading(`Score Configs (${data.meta.totalItems} total, page ${data.meta.page}/${data.meta.totalPages})`);

        const rows = data.data.map((sc) => [
          sc.name,
          sc.dataType,
          formatRange(sc),
          sc.isArchived ? "Yes" : "No",
          sc.description?.slice(0, 30) ?? "—",
          new Date(sc.createdAt).toLocaleString(),
        ]);

        table(["Name", "Data Type", "Range", "Archived", "Description", "Created"], rows);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  scoreConfigs
    .command("get <configId>")
    .description("Get score config details")
    .action(async (configId: string) => {
      try {
        const sc = await get<ScoreConfig>(`/score-configs/${configId}`);

        if (isJsonMode()) {
          json(sc);
          return;
        }

        heading("Score Config Details");
        keyValue([
          ["ID", sc.id],
          ["Name", sc.name],
          ["Data Type", sc.dataType],
          ["Range", formatRange(sc)],
          ["Archived", sc.isArchived ? "Yes" : "No"],
          ["Description", sc.description ?? "—"],
          ["Created", new Date(sc.createdAt).toLocaleString()],
          ["Updated", new Date(sc.updatedAt).toLocaleString()],
        ]);

        if (sc.categories && sc.categories.length > 0) {
          heading("Categories");
          const catRows = sc.categories.map((c) => [c.label, String(c.value)]);
          table(["Label", "Value"], catRows);
        }
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  scoreConfigs
    .command("create")
    .description("Create a score config")
    .requiredOption("--name <name>", "Config name")
    .requiredOption("--data-type <type>", "Data type (NUMERIC, BOOLEAN, CATEGORICAL)")
    .option("--min <n>", "Min value (NUMERIC)")
    .option("--max <n>", "Max value (NUMERIC)")
    .option("--categories <json>", "Categories JSON array [{label, value}]")
    .option("--description <d>", "Description")
    .action(async (opts) => {
      try {
        const body: CreateScoreConfigRequest = {
          name: opts.name,
          dataType: opts.dataType as ScoreDataType,
        };
        if (opts.min !== undefined) body.minValue = parseFloat(opts.min);
        if (opts.max !== undefined) body.maxValue = parseFloat(opts.max);
        if (opts.categories) body.categories = JSON.parse(opts.categories);
        if (opts.description) body.description = opts.description;

        const result = await post<ScoreConfig>("/score-configs", body);

        if (isJsonMode()) {
          json(result);
          return;
        }

        success(`Score config created: ${result.name}`);
        keyValue([
          ["ID", result.id],
          ["Name", result.name],
          ["Data Type", result.dataType],
        ]);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  scoreConfigs
    .command("update <configId>")
    .description("Update a score config")
    .option("--description <d>", "New description")
    .option("--is-archived <bool>", "Archive/unarchive (true/false)")
    .action(async (configId: string, opts) => {
      try {
        const body: Record<string, unknown> = {};
        if (opts.description !== undefined) body.description = opts.description;
        if (opts.isArchived !== undefined) body.isArchived = opts.isArchived === "true";

        if (Object.keys(body).length === 0) {
          error("No update fields provided. Use --description or --is-archived.");
          process.exit(1);
        }

        const result = await patch<ScoreConfig>(`/score-configs/${configId}`, body);

        if (isJsonMode()) {
          json(result);
          return;
        }

        success(`Score config updated: ${result.name}`);
        keyValue([
          ["ID", result.id],
          ["Name", result.name],
          ["Archived", result.isArchived ? "Yes" : "No"],
          ["Description", result.description ?? "—"],
        ]);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });
}

function formatRange(sc: ScoreConfig): string {
  if (sc.dataType === "BOOLEAN") return "0–1";
  if (sc.dataType === "CATEGORICAL") {
    return sc.categories ? `${sc.categories.length} categories` : "—";
  }
  const min = sc.minValue != null ? String(sc.minValue) : "—∞";
  const max = sc.maxValue != null ? String(sc.maxValue) : "∞";
  return `${min}–${max}`;
}
