# AGENTS.md — Delež

This repository is prepared for agent-based development with **Mistral Vibe** (project config in `.vibe/`, skills in `.agents/skills/`, MCP servers in `.mcp.json` / `.vibe/config.toml`). These instructions apply to the agent and to humans.

## Commands (setup, run, lint, tests)

Prerequisites: .NET 10 SDK, Node.js 22+, Docker Desktop.

```bash
# Setup (first clone)
cp .env.example .env                 # if .env does not exist yet
dotnet tool restore                  # dotnet-ef
cd frontend && npm install && cd ..

# Database (PostgreSQL via Docker) and migrations
docker compose up -d
dotnet ef database update --project backend

# Run locally
dotnet run --project backend         # API: http://localhost:5000, Swagger: /swagger
cd frontend && npm run dev           # app: http://localhost:5173

# Lint — always before committing
dotnet format --verify-no-changes    # backend (style check)
cd frontend && npm run lint          # frontend (ESLint)

# Tests and build
dotnet test backend.tests -c Release
dotnet publish backend -c Release -o publish
cd frontend && npm run build
```

## Project structure

```
├── frontend/          # Vue 3 + Vite + Vuetify + Pinia SPA
│   └── src/           # api/ (axios calls), views/, components/, router/, stores/, utils/
├── backend/           # ASP.NET Core Web API (.NET 10)
│   └── Controllers/ Services/ Domain/ Dto/ Models/ Data/ (EF Core + migrations)
├── backend.tests/     # xUnit tests for the business logic
├── docs/              # 01–07 design/scope/model/architecture/stories/wireframes/review
│   ├── adr/           # architecture decision records (ADRs)
│   └── specs/         # feature specs (spec.md, plan.md, tasks.md)
├── .agents/skills/    # skills for repeatable procedures (the agent loads them on demand)
├── .vibe/             # agent project config: config.toml, hooks.toml, hooks/
├── .mcp.json          # MCP servers (GitHub, delez) — also readable by other tools
├── mcp-server/        # MCP server for agent access to the app via its REST API (Node, stdio) — see mcp-server/README.md
├── docker-compose.yml # only the PostgreSQL database
└── Delez.slnx
```

## Documentation — when to read it

- For project context, read `docs/01`–`docs/07` (especially `04` architecture and `07` review of the taken-over project).
- Before implementing a **new feature, always read first** `docs/05-uporabniske-zgodbe.md` (find the matching US-xx and its acceptance criteria) and `docs/03-podatkovni-model.md`; write the feature specification to `docs/specs/NNN-<name>/{spec.md,plan.md,tasks.md}`.
- Before an architectural decision, read the existing ADRs in `docs/adr/`; record a new decision as a new ADR (skill `new-adr`).

## Coding and naming conventions

- **Backend (C#):** PascalCase classes/methods, Slovenian domain names (`Strosek`, `Skupina`, `Nakazilo`); async methods end with `Async`; responses are `record` DTOs, requests are classes with `DataAnnotations` in `backend/Dto/`; business logic in `backend/Domain/` as pure static methods (no EF, easily testable); data access in `backend/Services/` (register in `Program.cs` with `AddScoped`); group controllers extend `SkupinaControllerBase` and always check `PreberiUporabnikId` + `DostopService.PreveriAsync` + `OdgovorZaDostop`, with `[ProducesResponseType]` for 200/201/400/401/403/404.
- **Frontend (Vue 3):** `<script setup>`, Slovenian variable/function names; API calls only through the shared axios client in `src/api/*.js`; new pages in `src/views/` + route in `src/router/index.js`; Vuetify components.
- **Tests:** xUnit in `backend.tests/`, one class per feature (`XxxTests.cs`), test names in Slovenian, pattern `Kaj_SoPogoji_TorejRezultat`.
- **Comments** in code and config files: short and factual, only what is not obvious from the code itself — no deliberation, no restating the obvious.
- Never use reserved keywords (`do`, `class`, ...) as C#/JS identifiers; map an external name explicitly instead (e.g. `[FromQuery(Name = "do")] DateOnly? doDatum`).
- Commit messages and PR descriptions in Slovenian.

## Rule before submitting changes

The agent **must run** `dotnet format --verify-no-changes`, `dotnet test backend.tests -c Release` and `cd frontend && npm run lint` before every commit/PR (commands above). If anything fails, fix it first, then commit and open the PR. The CI pipeline `.github/workflows/ci-cd.yml` must stay green. Work on your own branch (`feat/...`, `fix/...`); merge into `main` via a pull request.

## Protected files and dangerous commands

The agent **must not modify these without explicit user confirmation** (enforced by hook `.vibe/hooks/guard.py`):

- `backend/Data/Migrations/**` (migrations — only via `dotnet ef migrations add`)
- `.github/workflows/**` (CI pipeline)
- `.env`, `.env.*` (except `.env.example`), `secrets.json`, private keys (`*.pem`, `*.key`, `id_rsa*`, `id_ed25519*`)
- `docker-compose.yml`, `backend/appsettings*.json`, `*.csproj` (environment configuration and dependencies)

Dangerous commands the agent must not run: `rm -rf`/`rm -fr`, `git push --force`/`-f`, `git reset --hard`, `git clean -fd`, `dotnet ef database drop`, `docker compose down -v`, `docker system prune -f`, `mkfs`, `dd ... of=/dev/...`, reading `.env` through the shell.

## Security (`.vibe/config.toml`, `.vibe/hooks.toml`)

- `denylist` for reading/writing `.env`, keys and `secrets.json` in `[tools.read_file]`/`[tools.edit]`/`[tools.write_file]`; `denylist` of dangerous commands in `[tools.bash]`.
- Hook `format-changed` (post_tool) runs the formatter/linter after every edit, only on the changed files: `eslint --fix` for `frontend/src/**`, `dotnet format --include` for `backend/**` and `backend.tests/**`.
- Hook `guard` (pre_tool, strict) blocks dangerous commands and writes to protected files (see above).
- The folder must be trusted for Vibe to load the project `.vibe/` (the first launch asks, or use `/trusted-folders`).

## MCP

`.mcp.json` (and equivalently `[[mcp_servers]]` in `.vibe/config.toml`) configures two MCP servers:

- **github** — `@modelcontextprotocol/server-github` for the repository, issues and PRs; token from the `GITHUB_PERSONAL_ACCESS_TOKEN` environment variable, never written into the config.
- **delez** — `mcp-server/` (build it first: `cd mcp-server && npm install && npm run build`), lets the agent *use* the app through its REST API (8 tools: reads + writes, 2 resources; see `mcp-server/README.md`). Credentials come from the environment variables `DELEZ_API_URL`, `DELEZ_AGENT_EMAIL`, `DELEZ_AGENT_PASSWORD` (dedicated agent account), never from the repo.
