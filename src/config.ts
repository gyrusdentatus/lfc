import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { homedir } from "os";
import { join } from "path";

const CONFIG_DIR = join(homedir(), ".langfuse-cli");
const CONFIG_FILE = join(CONFIG_DIR, "config.json");

export interface ProjectConfig {
  host: string;
  publicKey: string;
  secretKey: string;
}

export interface Config {
  currentProject: string;
  projects: Record<string, ProjectConfig>;
}

const DEFAULT_CONFIG: Config = {
  currentProject: "default",
  projects: {},
};

// Runtime override set by --project flag (does not persist)
let projectOverride: string | null = null;

export function setProjectOverride(name: string): void {
  projectOverride = name;
}

export function ensureConfigDir(): void {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

export function loadConfig(): Config {
  ensureConfigDir();
  if (!existsSync(CONFIG_FILE)) {
    return DEFAULT_CONFIG;
  }
  const raw = readFileSync(CONFIG_FILE, "utf-8");
  return JSON.parse(raw) as Config;
}

export function saveConfig(config: Config): void {
  ensureConfigDir();
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2) + "\n");
}

/**
 * Get the active project config.
 * Priority: env vars > --project flag > config file currentProject
 */
export function getCurrentProject(): ProjectConfig & { name: string } {
  // If --project flag explicitly names a config-file project, use it
  // (even when env vars are set — the user explicitly asked for this project)
  if (projectOverride) {
    const config = loadConfig();
    const project = config.projects[projectOverride];
    if (project) {
      return { ...project, name: projectOverride };
    }
    // Not in config — fall through to env vars or error
  }

  // Env vars win over config file's currentProject (so .env works without setup)
  const envHost = process.env.LANGFUSE_HOST;
  const envPublic = process.env.LANGFUSE_PUBLIC_KEY;
  const envSecret = process.env.LANGFUSE_SECRET_KEY;

  if (envPublic && envSecret) {
    return {
      name: "env",
      host: envHost ?? "https://cloud.langfuse.com",
      publicKey: envPublic,
      secretKey: envSecret,
    };
  }

  // Fall back to config file
  const config = loadConfig();
  const projectName = config.currentProject;
  const project = config.projects[projectName];

  if (!project) {
    throw new Error(
      `Project "${projectName}" not found in config. Run \`lfc auth setup\` or set LANGFUSE_PUBLIC_KEY + LANGFUSE_SECRET_KEY env vars.`
    );
  }

  return { ...project, name: projectName };
}

export function setCurrentProject(name: string): void {
  const config = loadConfig();
  if (!config.projects[name]) {
    throw new Error(`Project "${name}" not found in config.`);
  }
  config.currentProject = name;
  saveConfig(config);
}

export function addProject(
  name: string,
  project: ProjectConfig
): void {
  const config = loadConfig();
  config.projects[name] = project;
  if (Object.keys(config.projects).length === 1) {
    config.currentProject = name;
  }
  saveConfig(config);
}

export function removeProject(name: string): void {
  const config = loadConfig();
  if (!config.projects[name]) {
    throw new Error(`Project "${name}" not found.`);
  }
  delete config.projects[name];
  if (config.currentProject === name) {
    const remaining = Object.keys(config.projects);
    config.currentProject = remaining[0] ?? "default";
  }
  saveConfig(config);
}

export function getConfigPath(): string {
  return CONFIG_FILE;
}
