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
} from "../output.js";
import type {
  Dataset,
  DatasetItem,
  CreateDatasetRequest,
  CreateDatasetItemRequest,
  PaginatedResponse,
} from "../types.js";

export function registerDatasetsCommands(program: Command): void {
  const datasets = program
    .command("datasets")
    .description("Manage datasets and dataset items");

  datasets
    .command("list")
    .description("List datasets")
    .option("--limit <n>", "Max results", "20")
    .option("--page <n>", "Page number")
    .action(async (opts) => {
      try {
        const params: Record<string, string | number | boolean | undefined> = {
          limit: parseInt(opts.limit),
          page: opts.page ? parseInt(opts.page) : undefined,
        };

        const data = await get<PaginatedResponse<Dataset>>("/v2/datasets", { params });

        if (isJsonMode()) {
          json(data);
          return;
        }

        heading(`Datasets (${data.meta.totalItems} total, page ${data.meta.page}/${data.meta.totalPages})`);

        const rows = data.data.map((d) => [
          d.name,
          d.description?.slice(0, 40) ?? "—",
          String(Array.isArray(d.items) ? d.items.length : d.items ?? "—"),
          String(Array.isArray(d.runs) ? d.runs.length : d.runs ?? "—"),
          new Date(d.createdAt).toLocaleString(),
          new Date(d.updatedAt).toLocaleString(),
        ]);

        table(["Name", "Description", "Items", "Runs", "Created", "Updated"], rows);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  datasets
    .command("get <name>")
    .description("Get dataset details by name")
    .action(async (name: string) => {
      try {
        const dataset = await get<Dataset>(`/v2/datasets/${encodeURIComponent(name)}`);

        if (isJsonMode()) {
          json(dataset);
          return;
        }

        heading("Dataset Details");
        keyValue([
          ["ID", dataset.id],
          ["Name", dataset.name],
          ["Description", dataset.description ?? "—"],
          ["Items", String(Array.isArray(dataset.items) ? dataset.items.length : dataset.items ?? "—")],
          ["Runs", String(Array.isArray(dataset.runs) ? dataset.runs.length : dataset.runs ?? "—")],
          ["Created", new Date(dataset.createdAt).toLocaleString()],
          ["Updated", new Date(dataset.updatedAt).toLocaleString()],
          ["Last Run", dataset.lastRunAt ? new Date(dataset.lastRunAt).toLocaleString() : "—"],
        ]);

        if (dataset.metadata && Object.keys(dataset.metadata).length > 0) {
          heading("Metadata");
          console.log(JSON.stringify(dataset.metadata, null, 2));
        }
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  datasets
    .command("create")
    .description("Create a new dataset")
    .requiredOption("--name <name>", "Dataset name")
    .option("--description <d>", "Description")
    .option("--metadata <json>", "Metadata JSON")
    .action(async (opts) => {
      try {
        const body: CreateDatasetRequest = {
          name: opts.name,
        };
        if (opts.description) body.description = opts.description;
        if (opts.metadata) body.metadata = JSON.parse(opts.metadata);

        const result = await post<Dataset>("/v2/datasets", body);

        if (isJsonMode()) {
          json(result);
          return;
        }

        success(`Dataset created: ${result.name}`);
        keyValue([
          ["ID", result.id],
          ["Name", result.name],
        ]);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  // Subcommand group: datasets items
  const items = datasets
    .command("items")
    .description("Manage dataset items");

  items
    .command("list")
    .description("List items in a dataset")
    .requiredOption("--dataset <name>", "Dataset name")
    .option("--limit <n>", "Max results", "20")
    .option("--page <n>", "Page number")
    .action(async (opts) => {
      try {
        const params: Record<string, string | number | boolean | undefined> = {
          datasetName: opts.dataset,
          limit: parseInt(opts.limit),
          page: opts.page ? parseInt(opts.page) : undefined,
        };

        const data = await get<PaginatedResponse<DatasetItem>>("/dataset-items", { params });

        if (isJsonMode()) {
          json(data);
          return;
        }

        heading(`Dataset Items (${data.meta.totalItems} total, page ${data.meta.page}/${data.meta.totalPages})`);

        const rows = data.data.map((item) => [
          item.id,
          item.status,
          item.sourceTraceId ?? "—",
          truncateJson(item.input, 40),
          truncateJson(item.expectedOutput, 40),
          new Date(item.createdAt).toLocaleString(),
        ]);

        table(["ID", "Status", "Source Trace", "Input", "Expected Output", "Created"], rows);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  items
    .command("create")
    .description("Create a dataset item")
    .requiredOption("--dataset <name>", "Dataset name")
    .requiredOption("--input <json>", "Input JSON")
    .option("--expected-output <json>", "Expected output JSON")
    .option("--metadata <json>", "Metadata JSON")
    .option("--source-trace-id <id>", "Source trace ID")
    .option("--source-observation-id <id>", "Source observation ID")
    .action(async (opts) => {
      try {
        const body: CreateDatasetItemRequest = {
          datasetName: opts.dataset,
          input: JSON.parse(opts.input),
        };
        if (opts.expectedOutput) body.expectedOutput = JSON.parse(opts.expectedOutput);
        if (opts.metadata) body.metadata = JSON.parse(opts.metadata);
        if (opts.sourceTraceId) body.sourceTraceId = opts.sourceTraceId;
        if (opts.sourceObservationId) body.sourceObservationId = opts.sourceObservationId;

        const result = await post<DatasetItem>("/dataset-items", body);

        if (isJsonMode()) {
          json(result);
          return;
        }

        success(`Dataset item created: ${result.id}`);
        keyValue([
          ["ID", result.id],
          ["Dataset", result.datasetId],
          ["Status", result.status],
        ]);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  items
    .command("delete <itemId>")
    .description("Delete a dataset item")
    .action(async (itemId: string) => {
      try {
        await del(`/dataset-items/${itemId}`);
        success(`Deleted dataset item: ${itemId}`);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });
}

function truncateJson(val: unknown, maxLen: number): string {
  if (val == null) return "—";
  const s = JSON.stringify(val);
  return s.length > maxLen ? s.slice(0, maxLen) + "..." : s;
}
