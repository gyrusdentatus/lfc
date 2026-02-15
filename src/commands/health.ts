import type { Command } from "commander";
import { get } from "../client.js";
import { getCurrentProject } from "../config.js";
import { heading, keyValue, json, isJsonMode, error } from "../output.js";
import type { HealthResponse } from "../types.js";

export function registerHealthCommands(program: Command): void {
  program
    .command("health")
    .description("Check Langfuse API health and show current project info")
    .action(async () => {
      try {
        const project = getCurrentProject();
        const data = await get<HealthResponse>("/health");

        if (isJsonMode()) {
          json({
            status: data.status,
            version: data.version,
            host: project.host,
            project: project.name,
          });
          return;
        }

        heading("Langfuse Health");
        keyValue([
          ["Status", data.status === "OK" ? `\x1b[32m${data.status}\x1b[0m` : `\x1b[31m${data.status}\x1b[0m`],
          ["Version", data.version],
          ["Host", project.host],
          ["Project", project.name],
          ["Public Key", project.publicKey.slice(0, 15) + "..."],
        ]);
      } catch (err) {
        error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });
}
