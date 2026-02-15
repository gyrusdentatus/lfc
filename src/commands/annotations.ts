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
  AnnotationQueue,
  AnnotationQueueItem,
  PaginatedResponse,
} from "../types.js";

export function registerAnnotationsCommands(program: Command): void {
  const annotations = program
    .command("annotations")
    .description("Manage annotation queues and items");

  annotations
    .command("list")
    .description("List annotation queues")
    .option("--limit <n>", "Max results", "20")
    .option("--page <n>", "Page number")
    .action(async (opts) => {
      try {
        const params: Record<string, string | number | boolean | undefined> = {
          limit: parseInt(opts.limit),
          page: opts.page ? parseInt(opts.page) : undefined,
        };

        const data = await get<PaginatedResponse<AnnotationQueue>>("/annotation-queues", { params });

        if (isJsonMode()) {
          json(data);
          return;
        }

        heading(`Annotation Queues (${data.meta.totalItems} total, page ${data.meta.page}/${data.meta.totalPages})`);

        const rows = data.data.map((q) => [
          q.id.slice(0, 12),
          q.name,
          q.description?.slice(0, 30) ?? "—",
          String(q.scoreConfigIds.length),
          new Date(q.createdAt).toLocaleString(),
        ]);

        table(["ID", "Name", "Description", "Score Configs", "Created"], rows);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  annotations
    .command("get <queueId>")
    .description("Get annotation queue details")
    .action(async (queueId: string) => {
      try {
        const queue = await get<AnnotationQueue>(`/annotation-queues/${queueId}`);

        if (isJsonMode()) {
          json(queue);
          return;
        }

        heading("Annotation Queue Details");
        keyValue([
          ["ID", queue.id],
          ["Name", queue.name],
          ["Description", queue.description ?? "—"],
          ["Score Config IDs", queue.scoreConfigIds.length > 0 ? queue.scoreConfigIds.join(", ") : "—"],
          ["Project", queue.projectId],
          ["Created", new Date(queue.createdAt).toLocaleString()],
          ["Updated", new Date(queue.updatedAt).toLocaleString()],
        ]);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  annotations
    .command("create")
    .description("Create an annotation queue")
    .requiredOption("--name <name>", "Queue name")
    .option("--description <d>", "Description")
    .option("--score-config-ids <ids>", "Comma-separated score config IDs")
    .action(async (opts) => {
      try {
        const body: Record<string, unknown> = {
          name: opts.name,
        };
        if (opts.description) body.description = opts.description;
        if (opts.scoreConfigIds) {
          body.scoreConfigIds = opts.scoreConfigIds.split(",").map((s: string) => s.trim());
        }

        const result = await post<AnnotationQueue>("/annotation-queues", body);

        if (isJsonMode()) {
          json(result);
          return;
        }

        success(`Annotation queue created: ${result.name}`);
        keyValue([
          ["ID", result.id],
          ["Name", result.name],
        ]);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  // Subcommand group: annotations items
  const items = annotations
    .command("items")
    .description("Manage annotation queue items");

  items
    .command("list <queueId>")
    .description("List items in an annotation queue")
    .option("--status <status>", "Filter by status (PENDING, COMPLETED, DONE)")
    .option("--limit <n>", "Max results", "20")
    .option("--page <n>", "Page number")
    .action(async (queueId: string, opts) => {
      try {
        const params: Record<string, string | number | boolean | undefined> = {
          limit: parseInt(opts.limit),
          page: opts.page ? parseInt(opts.page) : undefined,
          status: opts.status,
        };

        const data = await get<PaginatedResponse<AnnotationQueueItem>>(
          `/annotation-queues/${queueId}/items`,
          { params }
        );

        if (isJsonMode()) {
          json(data);
          return;
        }

        heading(`Queue Items (${data.meta.totalItems} total, page ${data.meta.page}/${data.meta.totalPages})`);

        const rows = data.data.map((item) => [
          item.id.slice(0, 12),
          item.objectId.slice(0, 12),
          item.objectType,
          item.status,
          item.completedAt ? new Date(item.completedAt).toLocaleString() : "—",
          new Date(item.createdAt).toLocaleString(),
        ]);

        table(["ID", "Object", "Type", "Status", "Completed", "Created"], rows);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  items
    .command("add <queueId>")
    .description("Add an item to an annotation queue")
    .requiredOption("--object-id <id>", "Object ID (trace or observation)")
    .requiredOption("--object-type <type>", "Object type (TRACE, OBSERVATION)")
    .action(async (queueId: string, opts) => {
      try {
        const body = {
          objectId: opts.objectId,
          objectType: opts.objectType,
        };

        const result = await post<AnnotationQueueItem>(
          `/annotation-queues/${queueId}/items`,
          body
        );

        if (isJsonMode()) {
          json(result);
          return;
        }

        success(`Item added to annotation queue`);
        keyValue([
          ["ID", result.id],
          ["Object", result.objectId],
          ["Type", result.objectType],
          ["Status", result.status],
        ]);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  items
    .command("delete <queueId> <itemId>")
    .description("Remove an item from an annotation queue")
    .action(async (queueId: string, itemId: string) => {
      try {
        await del(`/annotation-queues/${queueId}/items/${itemId}`);
        success(`Deleted annotation queue item: ${itemId}`);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });
}
