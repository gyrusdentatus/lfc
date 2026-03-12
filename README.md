# lfc — Langfuse CLI

Fast, human-friendly CLI for [Langfuse](https://langfuse.com) observability. Works with Langfuse Cloud and self-hosted instances.
![lfc-demo](https://github.com/user-attachments/assets/bbad163c-3eb6-48fa-a55b-0139059d7f92)

**35 subcommands. 1 dependency. 89 minutes from first commit to full CLI.**

## Why

The official Langfuse CLI auto-generates commands from their OpenAPI spec. It covers everything but the UX is mechanical — 3 levels of `--help` to find a command, no saved credentials, no interactive mode, and v2 endpoints that don't work on self-hosted.

`lfc` is built for humans (and AI agents) who debug LLM pipelines. If you can't figure it out from `lfc -h`, it's a bug.

## Install (one line)

```bash
curl -fsSL https://raw.githubusercontent.com/gyrusdentatus/lfc/main/install.sh | bash
```

Or manually:

```bash
git clone https://github.com/gyrusdentatus/lfc.git
cd lfc
bun install

# Set up credentials
cp .env.example .env
# Edit .env with your Langfuse keys (from Settings → API Keys)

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

That's it. `bun link` creates a symlink and Bun runs TypeScript directly — no build step, no re-linking. Code changes are live immediately after pull.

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
lfc traces list --name my-pipeline --last 7d
lfc traces get                          # interactive picker
lfc traces get <traceId>

# Sessions
lfc sessions list --last 7d
lfc sessions get                        # interactive picker

# Observations (generations, spans, events)
lfc obs list --type GENERATION --limit 10
lfc obs get                             # interactive picker
lfc gen list --last 24h                 # shortcut for --type GENERATION

# Scores
lfc scores list
lfc scores create --trace-id <id> --name quality --value 0.9

# Score configs
lfc score-configs list
lfc score-configs create --name exploit_success --data-type BOOLEAN

# Prompts
lfc prompts list
lfc prompts get my-prompt --version 3

# Datasets
lfc datasets list
lfc datasets items list --dataset my-eval-set

# Models (pricing definitions)
lfc models list

# Annotations
lfc annotations list
lfc annotations items list <queueId>

# Comments
lfc comments list --object-id <traceId> --object-type TRACE

# Daily metrics
lfc metrics daily --last 7d
lfc metrics daily --last 30d --trace-name my-pipeline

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
lfc auth setup --name local --host http://langfuse.local:3000 \
  --public-key pk-lf-... --secret-key sk-lf-...

# Add cloud project
lfc auth setup --name production --public-key pk-lf-... --secret-key sk-lf-...

# List all configured projects
lfc auth status

# Use a specific project (overrides env vars)
lfc --project local traces list
lfc --project local auth test

# Switch default project (used when no --project flag and no env vars)
lfc auth switch local
lfc auth test
```

### Priority order

1. **`--project <name>`** — always wins, uses host+keys from config file
2. **Environment variables** (`LANGFUSE_PUBLIC_KEY` + `LANGFUSE_SECRET_KEY`) — overrides config file default
3. **Config file** `currentProject` — fallback when no env vars set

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

## Interactive Pickers

When you omit an ID argument, `lfc` shows the 10 most recent items and lets you pick:

```
$ lfc traces get
  1) viper-pipe-a7160d79  llm:classify    2.44s  $0.03
  2) viper-pipe-2f28045b  agent:exploit   4.75s  $0.30
  ...
Select [1-10]:
```

In `--json` mode, omitting the ID is an error (scripts should always pass explicit IDs).

## Tech

- **Runtime**: [Bun](https://bun.sh) (runs TypeScript directly, no build step)
- **Dependencies**: `commander` (that's it)
- **Auth**: HTTP Basic Auth (public key : secret key)
- **API**: Langfuse REST API v1 (`/api/public/*`) — works on Cloud and self-hosted

## License

[WTFPL](http://www.wtfpl.net/) — Do What The Fuck You Want To Public License
