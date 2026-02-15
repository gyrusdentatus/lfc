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
import type { Prompt, ChatMessage, CreatePromptRequest, PaginatedResponse } from "../types.js";

export function registerPromptsCommands(program: Command): void {
  const prompts = program
    .command("prompts")
    .description("Manage prompt templates");

  prompts
    .command("list")
    .description("List prompts with optional filters")
    .option("--name <name>", "Filter by prompt name")
    .option("--label <label>", "Filter by label")
    .option("--tag <tag>", "Filter by tag")
    .option("--limit <n>", "Max results", "20")
    .option("--page <n>", "Page number")
    .action(async (opts) => {
      try {
        const params: Record<string, string | number | boolean | undefined> = {
          limit: parseInt(opts.limit),
          page: opts.page ? parseInt(opts.page) : undefined,
          name: opts.name,
          label: opts.label,
          tag: opts.tag,
        };

        const data = await get<PaginatedResponse<Prompt>>("/v2/prompts", { params });

        if (isJsonMode()) {
          json(data);
          return;
        }

        heading(`Prompts (${data.meta.totalItems} total, page ${data.meta.page}/${data.meta.totalPages})`);

        const rows = data.data.map((p) => [
          p.name,
          String(p.version),
          p.type,
          p.labels.length > 0 ? p.labels.join(", ") : "—",
          p.tags.length > 0 ? p.tags.join(", ") : "—",
          new Date(p.createdAt).toLocaleString(),
        ]);

        table(["Name", "Version", "Type", "Labels", "Tags", "Created"], rows);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  prompts
    .command("get <name>")
    .description("Get a specific prompt by name")
    .option("--version <v>", "Specific version number")
    .option("--label <label>", "Get prompt with specific label (e.g. production)")
    .action(async (name: string, opts) => {
      try {
        const params: Record<string, string | number | boolean | undefined> = {};
        if (opts.version) params.version = parseInt(opts.version);
        if (opts.label) params.label = opts.label;

        const prompt = await get<Prompt>(`/v2/prompts/${encodeURIComponent(name)}`, { params });

        if (isJsonMode()) {
          json(prompt);
          return;
        }

        heading("Prompt Details");
        keyValue([
          ["Name", prompt.name],
          ["Version", String(prompt.version)],
          ["Type", prompt.type],
          ["Labels", prompt.labels.length > 0 ? prompt.labels.join(", ") : "—"],
          ["Tags", prompt.tags.length > 0 ? prompt.tags.join(", ") : "—"],
          ["Created", new Date(prompt.createdAt).toLocaleString()],
        ]);

        heading("Prompt Content");
        if (typeof prompt.prompt === "string") {
          console.log(prompt.prompt);
        } else {
          console.log(JSON.stringify(prompt.prompt, null, 2));
        }

        if (prompt.config && Object.keys(prompt.config).length > 0) {
          heading("Config");
          console.log(JSON.stringify(prompt.config, null, 2));
        }
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  prompts
    .command("create")
    .description("Create a new prompt version")
    .requiredOption("--name <name>", "Prompt name")
    .requiredOption("--type <type>", "Prompt type (text or chat)")
    .requiredOption("--prompt <content>", "Prompt content (string for text, JSON for chat)")
    .option("--labels <labels>", "Comma-separated labels")
    .option("--tags <tags>", "Comma-separated tags")
    .option("--config <json>", "Config JSON")
    .action(async (opts) => {
      try {
        let promptContent: string | ChatMessage[];
        if (opts.type === "chat") {
          try {
            promptContent = JSON.parse(opts.prompt) as ChatMessage[];
          } catch {
            throw new Error("Chat prompt must be valid JSON array of messages");
          }
        } else {
          promptContent = opts.prompt;
        }

        const body: CreatePromptRequest = {
          name: opts.name,
          type: opts.type,
          prompt: promptContent,
        };
        if (opts.labels) body.labels = opts.labels.split(",").map((s: string) => s.trim());
        if (opts.tags) body.tags = opts.tags.split(",").map((s: string) => s.trim());
        if (opts.config) body.config = JSON.parse(opts.config);

        const result = await post<Prompt>("/v2/prompts", body);

        if (isJsonMode()) {
          json(result);
          return;
        }

        success(`Prompt created: ${result.name} v${result.version}`);
        keyValue([
          ["Name", result.name],
          ["Version", String(result.version)],
          ["Type", result.type],
        ]);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  prompts
    .command("delete <name>")
    .description("Delete a prompt (all versions or specific version)")
    .option("--version <v>", "Delete specific version only")
    .action(async (name: string, opts) => {
      try {
        if (opts.version) {
          await del(`/v2/prompts/${encodeURIComponent(name)}/versions/${opts.version}`);
          success(`Deleted prompt "${name}" version ${opts.version}`);
        } else {
          await del(`/v2/prompts/${encodeURIComponent(name)}`);
          success(`Deleted all versions of prompt "${name}"`);
        }
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });
}
