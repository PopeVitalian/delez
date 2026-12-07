# AGENTS.md — Delež

Repozitorij je pripravljen za delo s kodirnim agentom **Mistral Vibe** (projektna konfiguracija v `.vibe/`, skill-i v `.agents/skills/`, MCP strežniki v `.mcp.json` / `.vibe/config.toml`). Navodila veljajo za agenta in človeka.

## Ukazi (namestitev, zagon, lint, testi)

Predpostavke: .NET 10 SDK, Node.js 22+, Docker Desktop.

```bash
# Namestitev (ob prvem klonu)
cp .env.example .env                 # če .env še ne obstaja
dotnet tool restore                  # dotnet-ef
cd frontend && npm install && cd ..

# Baza (PostgreSQL prek Dockerja) in migracije
docker compose up -d
dotnet ef database update --project backend

# Zagon lokalno
dotnet run --project backend         # API: http://localhost:5000, Swagger: /swagger
cd frontend && npm run dev           # aplikacija: http://localhost:5173

# Lint — vedno pred oddajo sprememb
dotnet format --verify-no-changes    # backend (preveri slog)
cd frontend && npm run lint          # frontend (ESLint)

# Testi in build
dotnet test backend.tests -c Release
dotnet publish backend -c Release -o publish
cd frontend && npm run build
```

## Struktura projekta

```
├── frontend/          # Vue 3 + Vite + Vuetify + Pinia SPA
│   └── src/           # api/ (axios klici), views/, components/, router/, stores/, utils/
├── backend/           # ASP.NET Core Web API (.NET 10)
│   └── Controllers/ Services/ Domain/ Dto/ Models/ Data/ (EF Core + migracije)
├── backend.tests/     # xUnit testi poslovne logike
├── docs/              # 01–07 zasnova/obseg/model/arhitektura/zgodbe/wireframes/pregled
│   ├── adr/           # arhitekturne odločitve (ADRs)
│   └── specs/         # specifikacije funkcionalnosti (spec.md, plan.md, tasks.md)
├── .agents/skills/    # skill-i za ponovljive postopke (agent jih naloži po potrebi)
├── .vibe/             # konfiguracija agenta: config.toml, hooks.toml, hooks/
├── .mcp.json          # MCP strežniki (GitHub) — berljivo tudi za druga orodja
├── docker-compose.yml # samo baza PostgreSQL
└── Delez.slnx
```

## Dokumentacija — kdaj jo prebrati

- Za kontekst o projektu preberi `docs/01`–`docs/07` (še posebej `04` arhitektura in `07` pregled prevzetega projekta).
- Ob **novi funkcionalnosti vedno najprej preberi** `docs/05-uporabniske-zgodbe.md` (poišči ustrezen US-xx in njegove acceptance criteria) in `docs/03-podatkovni-model.md`; specifikacijo nove funkcionalnosti zapiši v `docs/specs/NNN-<ime>/{spec.md,plan.md,tasks.md}`.
- Pred arhitekturno odločitvijo preberi obstoječe ADR-je v `docs/adr/`; novo odločitev zapiši kot nov ADR (skill `nov-adr`).

## Konvencije kodiranja in poimenovanja

- **Backend (C#):** PascalCase razredi/metode, slovenska domenska imena (`Strosek`, `Skupina`, `Nakazilo`); asinhrone metode končajo z `Async`; odgovori so `record` DTO, zahtevki razredi z `DataAnnotations` v `backend/Dto/`; poslovna logika v `backend/Domain/` kot čiste statične metode (brez EF, enostavno testabilne); dostop do podatkov v `backend/Services/` (registracija v `Program.cs` z `AddScoped`); kontrolerji za skupine nasledijo `SkupinaControllerBase` in vedno preverijo `PreberiUporabnikId` + `DostopService.PreveriAsync` + `OdgovorZaDostop`, z `[ProducesResponseType]` za 200/201/400/401/403/404.
- **Frontend (Vue 3):** `<script setup>`, slovenska imena spremenljivk/funkcij; API klici samo prek skupnega axios odjemalca v `src/api/*.js`; nove strani v `src/views/` + ruta v `src/router/index.js`; komponente iz Vuetify.
- **Testi:** xUnit v `backend.tests/`, en razred na funkcionalnost (`XxxTests.cs`), imena testov `Kaj_SoPogoji_TorejRezultat`.
- Sporočila commitov in opisi PR v slovenščini.

## Pravilo pred oddajo sprememb

Agent **mora pred vsakim commitom/PR zagnati** `dotnet format --verify-no-changes`, `dotnet test backend.tests -c Release` in `cd frontend && npm run lint` (ukazi zgoraj). Če kateri koli pade, najprej popravi, šele nato commitaj in odpri PR. CI cevovod `.github/workflows/ci-cd.yml` mora ostati zelen. Delaš v svoji veji (`feat/...`, `fix/...`), v `main` se združuje prek pull requesta.

## Zaščitene datoteke in nevarni ukazi

Agent **ne sme spreminjati brez izrecne potrditve uporabnika** (blokira ga hook `.vibe/hooks/guard.py`):

- `backend/Data/Migrations/**` (migracije — vedno samo prek `dotnet ef migrations add`)
- `.github/workflows/**` (CI cevovod)
- `.env`, `.env.*` (razen `.env.example`), `secrets.json`, zasebni ključi (`*.pem`, `*.key`, `id_rsa*`, `id_ed25519*`)
- `docker-compose.yml`, `backend/appsettings*.json`, `*.csproj` (konfiguracija okolja in odvisnosti)

Nevarni ukazi, ki jih agent ne sme izvajati: `rm -rf`/`rm -fr`, `git push --force`/`-f`, `git reset --hard`, `git clean -fd`, `dotnet ef database drop`, `docker compose down -v`, `docker system prune -f`, `mkfs`, `dd ... of=/dev/...`, branje `.env` prek shella.

## Varnost (`.vibe/config.toml`, `.vibe/hooks.toml`)

- `denylist` za branje/pisanje `.env`, ključev in `secrets.json` v `[tools.read_file]`/`[tools.edit]`/`[tools.write_file]`; `denylist` nevarnih ukazov v `[tools.bash]`.
- Hook `format-spremembe` (post_tool) po vsakem urejanju požene formatter/linter samo na spremenjenih datotekah: `eslint --fix` za `frontend/src/**`, `dotnet format --include` za `backend/**` in `backend.tests/**`.
- Hook `guard` (pre_tool, strict) blokira nevarne ukaze in pisanje v zaščitene datoteke (glej zgoraj).
- Mapa mora biti zaupana (trusted), da Vibe naloži projektni `.vibe/` (prvi zagon vpraša za zaupanje / `/trusted-folders`).

## MCP

`.mcp.json` (in enakovredno `[[mcp_servers]]` v `.vibe/config.toml`) konfigurirata **GitHub MCP strežnik** (`@modelcontextprotocol/server-github`) za dostop do repozitorija, issuejev in PR-jev. Žetonov in gesel NE pišemo v konfiguracijo — strežnik prebere `GITHUB_PERSONAL_ACCESS_TOKEN` iz okoljske spremenljivke (npr. iz `~/.vibe/.env` ali izvoženo v terminalu).
