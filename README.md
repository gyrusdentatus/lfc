# lfc — Langfuse CLI

CLI tool for querying and managing Langfuse traces, sessions, observations, scores, and metrics. Built for SpeakToJade.

## Quickstart

```bash
# Clone and install
git clone git@github.com:SpeakToJade/stj-langfuse-cli.git
cd stj-langfuse-cli
bun install

# Set up credentials (copy from speaktojade/.env or Langfuse dashboard)
cp .env.example .env
# Edit .env with your keys

# Link globally
bun link

# Verify
lfc health
lfc auth test
```

## Updating

```bash
git pull
```

That's it. `bun link` creates a symlink to the project directory and bun runs TypeScript directly — no build step, no re-linking. Code changes are live immediately after pull.

Only re-run `bun install` if dependencies changed (you'll get import errors if they did).

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `LANGFUSE_PUBLIC_KEY` | Yes | Your Langfuse public key (`pk-lf-...`) |
| `LANGFUSE_SECRET_KEY` | Yes | Your Langfuse secret key (`sk-lf-...`) |
| `LANGFUSE_HOST` | No | Langfuse host (default: `https://cloud.langfuse.com`) |

Env vars override the config file, so just having a `.env` is enough to get started.

## Usage

```bash
# Health check
lfc health

# Traces
lfc traces list --last 24h --limit 10
lfc traces list --name jade-chat-response --last 7d
lfc traces get <traceId>

# Sessions
lfc sessions list --last 7d
lfc sessions get <sessionId>

# Observations (generations, spans, events)
lfc observations list --type GENERATION --limit 10
lfc observations get <observationId>
lfc generations list --last 24h    # shortcut for --type GENERATION

# Scores
lfc scores list
lfc scores create --trace-id <id> --name quality --value 0.9

# Daily metrics
lfc metrics daily --last 7d
lfc metrics daily --last 30d --trace-name jade-chat-response

# JSON output (pipe to jq)
lfc traces list --last 1h --json | jq '.data[] | .name'
```

## Global Flags

| Flag | Description |
|------|-------------|
| `--json` | Output raw JSON for piping |
| `--verbose` | Show HTTP request/response details |
| `--project <name>` | Override active project (runtime only) |

## Multi-Project Config

Manage multiple Langfuse instances (cloud, self-hosted, staging) from one CLI.

```bash
# Add a self-hosted Langfuse instance
lfc auth setup --name popos --host http://192.168.1.245:3000 \
  --public-key pk-lf-... --secret-key sk-lf-...

# Add cloud project
lfc auth setup --name production --public-key pk-lf-... --secret-key sk-lf-...

# List all configured projects
lfc auth status

# Use a specific project (overrides env vars)
lfc --project popos traces list
lfc --project popos auth test

# Switch default project (used when no --project flag and no env vars)
lfc auth switch popos
lfc auth test
```

### Priority order

1. **`--project <name>`** — always wins, uses host+keys from config file
2. **Environment variables** (`LANGFUSE_PUBLIC_KEY` + `LANGFUSE_SECRET_KEY`) — overrides config file default
3. **Config file** `currentProject` — fallback when no env vars set

This means if you have cloud Langfuse keys in your `.bashrc`, use `--project popos` to talk to self-hosted instead.

Config stored at `~/.langfuse-cli/config.json`.

## Time Filters

Most list commands support `--last`, `--from`, and `--to`:

```bash
--last 30m     # last 30 minutes
--last 1h      # last hour
--last 24h     # last day
--last 7d      # last week
--last 2w      # last 2 weeks
--from 2026-02-01T00:00:00Z --to 2026-02-15T00:00:00Z
```

## Tech

- **Runtime**: Bun
- **Language**: TypeScript (strict)
- **Dependencies**: `commander` (that's it)
- **Auth**: Basic Auth (public key : secret key)
- **API**: Langfuse REST API v2 (`/api/public/*`)
