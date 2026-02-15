import type { Command } from "commander";
import { get, post, del } from "../client.js";
import {
  heading,
  table,
  keyValue,
  json,
  isJsonMode,
  error,
  success,
  formatCost,
} from "../output.js";
import type { ModelDef, CreateModelRequest, PaginatedResponse } from "../types.js";

export function registerModelsCommands(program: Command): void {
  const models = program
    .command("models")
    .description("Manage model definitions and pricing");

  models
    .command("list")
    .description("List model definitions")
    .option("--limit <n>", "Max results", "20")
    .option("--page <n>", "Page number")
    .action(async (opts) => {
      try {
        const params: Record<string, string | number | boolean | undefined> = {
          limit: parseInt(opts.limit),
          page: opts.page ? parseInt(opts.page) : undefined,
        };

        const data = await get<PaginatedResponse<ModelDef>>("/models", { params });

        if (isJsonMode()) {
          json(data);
          return;
        }

        heading(`Models (${data.meta.totalItems} total, page ${data.meta.page}/${data.meta.totalPages})`);

        const rows = data.data.map((m) => [
          m.modelName,
          m.matchPattern,
          m.unit,
          formatPrice(m.inputPrice),
          formatPrice(m.outputPrice),
          m.startDate ?? "—",
        ]);

        table(["Name", "Match Pattern", "Unit", "Input Price", "Output Price", "Start Date"], rows);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  models
    .command("get <modelId>")
    .description("Get model definition details")
    .action(async (modelId: string) => {
      try {
        const model = await get<ModelDef>(`/models/${modelId}`);

        if (isJsonMode()) {
          json(model);
          return;
        }

        heading("Model Details");
        keyValue([
          ["ID", model.id],
          ["Name", model.modelName],
          ["Match Pattern", model.matchPattern],
          ["Unit", model.unit],
          ["Input Price", formatPrice(model.inputPrice)],
          ["Output Price", formatPrice(model.outputPrice)],
          ["Total Price", formatPrice(model.totalPrice)],
          ["Start Date", model.startDate ?? "—"],
          ["Tokenizer", model.tokenizerId ?? "—"],
        ]);

        if (model.tokenizerConfig && Object.keys(model.tokenizerConfig).length > 0) {
          heading("Tokenizer Config");
          console.log(JSON.stringify(model.tokenizerConfig, null, 2));
        }
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  models
    .command("create")
    .description("Create a model definition")
    .requiredOption("--name <name>", "Model name")
    .requiredOption("--match-pattern <pattern>", "Regex match pattern")
    .requiredOption("--unit <unit>", "Unit (TOKENS, CHARACTERS, MILLISECONDS, SECONDS, IMAGES, REQUESTS)")
    .option("--input-price <n>", "Input price per unit")
    .option("--output-price <n>", "Output price per unit")
    .option("--total-price <n>", "Total price per unit")
    .option("--start-date <date>", "Start date (ISO)")
    .option("--tokenizer-id <id>", "Tokenizer ID (openai, claude)")
    .option("--tokenizer-config <json>", "Tokenizer config JSON")
    .action(async (opts) => {
      try {
        const body: CreateModelRequest = {
          modelName: opts.name,
          matchPattern: opts.matchPattern,
          unit: opts.unit,
        };
        if (opts.inputPrice) body.inputPrice = parseFloat(opts.inputPrice);
        if (opts.outputPrice) body.outputPrice = parseFloat(opts.outputPrice);
        if (opts.totalPrice) body.totalPrice = parseFloat(opts.totalPrice);
        if (opts.startDate) body.startDate = opts.startDate;
        if (opts.tokenizerId) body.tokenizerId = opts.tokenizerId;
        if (opts.tokenizerConfig) body.tokenizerConfig = JSON.parse(opts.tokenizerConfig);

        const result = await post<ModelDef>("/models", body);

        if (isJsonMode()) {
          json(result);
          return;
        }

        success(`Model created: ${result.modelName}`);
        keyValue([
          ["ID", result.id],
          ["Name", result.modelName],
          ["Match Pattern", result.matchPattern],
          ["Unit", result.unit],
        ]);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  models
    .command("delete <modelId>")
    .description("Delete a model definition")
    .action(async (modelId: string) => {
      try {
        await del(`/models/${modelId}`);
        success(`Deleted model: ${modelId}`);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });
}

function formatPrice(n: number | null | undefined): string {
  if (n == null) return "—";
  return `$${n.toFixed(8)}`;
}
