#!/usr/bin/env bun
import { Command } from "commander";
import { setJsonMode } from "./output.js";
import { setVerbose } from "./client.js";
import { setProjectOverride } from "./config.js";
import { registerHealthCommands } from "./commands/health.js";
import { registerAuthCommands } from "./commands/auth.js";
import { registerTracesCommands } from "./commands/traces.js";
import { registerSessionsCommands } from "./commands/sessions.js";
import { registerObservationsCommands } from "./commands/observations.js";
import { registerScoresCommands } from "./commands/scores.js";
import { registerMetricsCommands } from "./commands/metrics.js";
import { registerPromptsCommands } from "./commands/prompts.js";
import { registerDatasetsCommands } from "./commands/datasets.js";
import { registerModelsCommands } from "./commands/models.js";
import { registerScoreConfigsCommands } from "./commands/score-configs.js";
import { registerAnnotationsCommands } from "./commands/annotations.js";
import { registerCommentsCommands } from "./commands/comments.js";

const program = new Command();

program
  .name("lfc")
  .description("Langfuse CLI — trace, session, and metrics management for SpeakToJade")
  .version("0.1.0")
  .option("--json", "Output raw JSON (for piping)")
  .option("--verbose", "Show HTTP request/response details")
  .option("--project <name>", "Override active project")
  .hook("preAction", (thisCommand) => {
    const opts = thisCommand.opts();
    if (opts.json) setJsonMode(true);
    if (opts.verbose) setVerbose(true);
    if (opts.project) setProjectOverride(opts.project as string);
  });

registerHealthCommands(program);
registerAuthCommands(program);
registerTracesCommands(program);
registerSessionsCommands(program);
registerObservationsCommands(program);
registerScoresCommands(program);
registerMetricsCommands(program);
registerPromptsCommands(program);
registerDatasetsCommands(program);
registerModelsCommands(program);
registerScoreConfigsCommands(program);
registerAnnotationsCommands(program);
registerCommentsCommands(program);

program.parse();
