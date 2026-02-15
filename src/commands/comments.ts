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
import type {
  Comment,
  CreateCommentRequest,
  CommentObjectType,
  PaginatedResponse,
} from "../types.js";

export function registerCommentsCommands(program: Command): void {
  const comments = program
    .command("comments")
    .description("Manage comments on traces, observations, sessions, and prompts");

  comments
    .command("list")
    .description("List comments")
    .option("--object-id <id>", "Filter by object ID")
    .option("--object-type <type>", "Filter by object type (TRACE, OBSERVATION, SESSION, PROMPT)")
    .option("--limit <n>", "Max results", "20")
    .option("--page <n>", "Page number")
    .action(async (opts) => {
      try {
        const params: Record<string, string | number | boolean | undefined> = {
          limit: parseInt(opts.limit),
          page: opts.page ? parseInt(opts.page) : undefined,
          objectId: opts.objectId,
          objectType: opts.objectType,
        };

        const data = await get<PaginatedResponse<Comment>>("/comments", { params });

        if (isJsonMode()) {
          json(data);
          return;
        }

        heading(`Comments (${data.meta.totalItems} total, page ${data.meta.page}/${data.meta.totalPages})`);

        const rows = data.data.map((c) => [
          c.id.slice(0, 12),
          c.objectType,
          c.objectId.slice(0, 12),
          c.content.length > 50 ? c.content.slice(0, 50) + "..." : c.content,
          c.authorUserId ?? "—",
          new Date(c.createdAt).toLocaleString(),
        ]);

        table(["ID", "Type", "Object", "Content", "Author", "Created"], rows);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  comments
    .command("get <commentId>")
    .description("Get comment details")
    .action(async (commentId: string) => {
      try {
        const comment = await get<Comment>(`/comments/${commentId}`);

        if (isJsonMode()) {
          json(comment);
          return;
        }

        heading("Comment Details");
        keyValue([
          ["ID", comment.id],
          ["Object Type", comment.objectType],
          ["Object ID", comment.objectId],
          ["Author", comment.authorUserId ?? "—"],
          ["Created", new Date(comment.createdAt).toLocaleString()],
          ["Updated", new Date(comment.updatedAt).toLocaleString()],
        ]);

        heading("Content");
        console.log(comment.content);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  comments
    .command("create")
    .description("Create a comment")
    .requiredOption("--object-id <id>", "Object ID to comment on")
    .requiredOption("--object-type <type>", "Object type (TRACE, OBSERVATION, SESSION, PROMPT)")
    .requiredOption("--content <text>", "Comment content")
    .action(async (opts) => {
      try {
        const body: CreateCommentRequest = {
          objectId: opts.objectId,
          objectType: opts.objectType as CommentObjectType,
          content: opts.content,
        };

        const result = await post<Comment>("/comments", body);

        if (isJsonMode()) {
          json(result);
          return;
        }

        success(`Comment created: ${result.id}`);
        keyValue([
          ["ID", result.id],
          ["Object", `${result.objectType}:${result.objectId}`],
        ]);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });
}
