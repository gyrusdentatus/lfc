import type { Command } from "commander";
import {
  loadConfig,
  addProject,
  removeProject,
  setCurrentProject,
  getCurrentProject,
  getConfigPath,
  type ProjectConfig,
} from "../config.js";
import { get } from "../client.js";
import {
  heading,
  keyValue,
  success,
  error,
  info,
  dim,
  json,
  isJsonMode,
  table,
} from "../output.js";
import type { HealthResponse, PaginatedResponse, Trace } from "../types.js";

export function registerAuthCommands(program: Command): void {
  const auth = program
    .command("auth")
    .description("Manage Langfuse project authentication");

  auth
    .command("setup")
    .description("Add or update a Langfuse project configuration")
    .option("--name <name>", "Project name", "default")
    .option("--public-key <key>", "Langfuse public key")
    .option("--secret-key <key>", "Langfuse secret key")
    .option("--host <url>", "Langfuse host URL", "https://cloud.langfuse.com")
    .action(async (opts) => {
      try {
        if (!opts.publicKey || !opts.secretKey) {
          error(
            "Both --public-key and --secret-key are required.\n" +
              "  Example: lfc auth setup --public-key pk-lf-... --secret-key sk-lf-..."
          );
          process.exit(1);
        }

        const project: ProjectConfig = {
          host: opts.host,
          publicKey: opts.publicKey,
          secretKey: opts.secretKey,
        };

        addProject(opts.name, project);
        success(`Project "${opts.name}" saved to ${getConfigPath()}`);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  auth
    .command("status")
    .description("Show all configured projects")
    .action(async () => {
      try {
        const config = loadConfig();

        // Check env vars
        const envPublic = process.env.LANGFUSE_PUBLIC_KEY;
        const envSecret = process.env.LANGFUSE_SECRET_KEY;

        if (isJsonMode()) {
          json({
            configPath: getConfigPath(),
            currentProject: config.currentProject,
            projects: config.projects,
            envVarsSet: !!(envPublic && envSecret),
          });
          return;
        }

        heading("Auth Status");
        info(`Config: ${getConfigPath()}`);

        if (envPublic && envSecret) {
          success(
            `Environment variables set (LANGFUSE_PUBLIC_KEY, LANGFUSE_SECRET_KEY) — these override config file`
          );
        }

        const projectNames = Object.keys(config.projects);
        if (projectNames.length === 0) {
          dim("  No projects configured in config file.");
          if (!envPublic || !envSecret) {
            dim("  Run `lfc auth setup` or set LANGFUSE_PUBLIC_KEY + LANGFUSE_SECRET_KEY env vars.");
          }
          return;
        }

        console.log();
        const rows = projectNames.map((name) => {
          const p = config.projects[name];
          const current = name === config.currentProject ? "→" : " ";
          return [current, name, p.host, p.publicKey.slice(0, 15) + "..."];
        });
        table(["", "Project", "Host", "Public Key"], rows);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  auth
    .command("switch <name>")
    .description("Switch active project")
    .action(async (name: string) => {
      try {
        setCurrentProject(name);
        success(`Switched to project "${name}"`);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  auth
    .command("remove <name>")
    .description("Remove a project configuration")
    .action(async (name: string) => {
      try {
        removeProject(name);
        success(`Project "${name}" removed`);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  auth
    .command("test")
    .description("Verify current credentials work")
    .action(async () => {
      try {
        const project = getCurrentProject();

        if (isJsonMode()) {
          const health = await get<HealthResponse>("/health");
          const traces = await get<PaginatedResponse<Trace>>("/traces", {
            params: { limit: 1 },
          });
          json({
            project: project.name,
            health: health.status,
            version: health.version,
            totalTraces: traces.meta.totalItems,
          });
          return;
        }

        heading("Auth Test");
        info(`Project: ${project.name}`);
        info(`Host: ${project.host}`);

        const health = await get<HealthResponse>("/health");
        success(`API: ${health.status} (v${health.version})`);

        const traces = await get<PaginatedResponse<Trace>>("/traces", {
          params: { limit: 1 },
        });
        success(`Connection: OK (${traces.meta.totalItems} total traces)`);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });
}
