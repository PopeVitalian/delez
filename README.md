# Delež

[![CI/CD](https://github.com/PopeVitalian/delez/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/PopeVitalian/delez/actions/workflows/ci-cd.yml)

Delež je spletna aplikacija za beleženje in delitev skupnih stroškov v gospodinjstvih. Člani skupine vnašajo stroške in jih razdelijo med tiste, ki jih koristijo, aplikacija pa sproti izračuna, kdo je komu koliko dolžan, in predlaga čim manj nakazil za poravnavo dolgov. Uporabnik je lahko član več skupin (npr. "Stanovanje Maribor" in "Doma"), pri čemer so finance posameznih skupin ločene, pravice pa so odvisne od njegove vloge v skupini.

## Tehnologije

| Del | Tehnologije |
| --- | --- |
| Frontend | Vue 3, Vite, Vue Router, Pinia, Axios, Vuetify |
| Backend | C#, ASP.NET Core Web API (.NET 10), Entity Framework Core (Npgsql), Swagger UI |
| Podatkovna baza | PostgreSQL 18 |
| Avtentikacija | JWT, BCrypt.Net |
| Lokalni razvoj | Docker in Docker Compose, Node.js in npm, Visual Studio Code, Git in GitHub |

## Struktura repozitorija

```
├── frontend/         # Vue 3 SPA
├── backend/          # ASP.NET Core Web API
├── docs/             # projektna dokumentacija
├── docker-compose.yml
└── Delez.slnx
```

## Zagon

Potrebuješ [.NET 10 SDK](https://dotnet.microsoft.com/download), [Node.js](https://nodejs.org) 22 ali novejši in [Docker Desktop](https://www.docker.com/products/docker-desktop).

1. Kloniraj repozitorij:

   ```
   git clone https://github.com/jurekucanITK/delez.git
   cd delez
   ```

2. Zaženi bazo:

   ```
   cp .env.example .env
   docker compose up -d
   ```

3. Ustvari tabele in zaženi backend:

   ```
   dotnet tool restore
   dotnet ef database update --project backend
   dotnet run --project backend
   ```

4. V novem terminalu zaženi frontend:

   ```
   cd frontend
   npm install
   npm run dev
   ```

Aplikacija teče na http://localhost:5173, Swagger UI pa na http://localhost:5000/swagger. Nastavitve za lokalni razvoj so že v `backend/appsettings.Development.json`, zato dodatna konfiguracija ni potrebna.

Ob naslednjih zagonih zadostujejo `docker compose up -d`, `dotnet run --project backend` in `npm run dev`. Ko potegneš nove spremembe, ponovno poženi `dotnet ef database update --project backend` in `npm install`.

## Nameščena aplikacija

- **Frontend:** https://delez-frontend.netlify.app/

## CI/CD cevovod (GitHub Actions)

Cevovod se sproži ob vsakem pull requestu v `main` in ob vsakem pushu v `main` ter poteka v štirih fazah:

1. **lint** — preveri slog kode z `dotnet format` (backend) in ESLint (frontend). Napaka v slogu povzroči padec cevovoda.
2. **build** — zgradi backend (`dotnet publish`) in frontend (`vite build`); odvisnosti NuGet in npm so predpomnjene, rezultati gradnje se shranijo kot artefakti.
3. **test** — požene 15 xUnit testov poslovne logike (delitev stroškov, izračun stanj, predlog nakazil) in shrani poročilo o pokritosti kode kot artefakt.
4. **deploy** — samo ob pushu v `main` in samo, če so lint, build in test uspešni: frontend se iz artefakta gradnje namesti na Netlify, backend pa prek deploy hooka na Render (okolje `production`).

## Agentno programiranje

Izbrano orodje: **Mistral Vibe** (CLI kodirni agent). Zaženemo ga v korenu repozitorija:

```
uv tool install mistral-vibe   # namestitev (če še ni)
vibe                           # zagon v korenu projekta
```

Ob prvem zagonu potrdimo zaupanje mape (trusted folder), da se naloži projektna konfiguracija `.vibe/`. Navodila za agenta se nato naložijo samodejno iz `AGENTS.md`; skill-i iz `.agents/skills/` so agentu na voljo na zahtevo (uporabnik pa prek `/ime-skilla`).

Pregled datotek za agenta (kaj je kje):

| Datoteka / mapa | Vsebina |
| --- | --- |
| `AGENTS.md` | glavna navodila: ukazi (namestitev/zagon/lint/testi), struktura projekta, dokumentacija, konvencije, pravilo »lint+testi pred oddajo«, zaščitene datoteke, varnost, MCP |
| `.agents/skills/` | ponovljivi postopki za agenta: `new-api-endpoint` (nov API endpoint), `new-adr` (nov arhitekturni odločitev), `new-frontend-page` (nova stran/komponenta) — vsak `SKILL.md` ima frontmatter `name` + `description` |
| `.vibe/config.toml` | projektna konfiguracija Vibe: varnostne omejitve (denylist `.env`/ključev/nevarnih ukazov) in MCP strežnik GitHub |
| `.vibe/hooks.toml` + `.vibe/hooks/` | hooki: `format-changed` (po urejanju samodejno formatter/linter na spremenjenih datotekah), `guard` (blokada nevarnih ukazov in pisanja v zaščitene datoteke) |
| `.mcp.json` | MCP strežniki za agenta: `github` (`@modelcontextprotocol/server-github`, žeton prek `GITHUB_PERSONAL_ACCESS_TOKEN`) in `delez` (lastni strežnik iz `mcp-server/`, poverilnice prek `DELEZ_*` okoljskih spremenljivk — nikoli v konfiguraciji) |
| `mcp-server/` | lastni MCP strežnik (TypeScript SDK, stdio), prek katerega agent uporablja aplikacijo prek njenega REST API-ja — 8 orodij (branje/pisanje), 2 vira; zagon in orodja v `mcp-server/README.md` |
| `docs/specs/` | specifikacije funkcionalnosti po specifikacijskem toku (`spec.md`, `plan.md`, `tasks.md`) |

## Dokumentacija

1. [Zasnova rešitve](docs/01-zasnova-resitve.md)
2. [Funkcionalnosti in obseg](docs/02-funkcionalnosti-in-obseg.md)
3. [Podatkovni model](docs/03-podatkovni-model.md)
4. [Arhitektura in tehnološki sklad](docs/04-arhitektura-in-tehnoloski-sklad.md)
5. [Uporabniške zgodbe](docs/05-uporabniske-zgodbe.md)
6. [Wireframes](docs/06-wireframes.md)
7. [Arhitekturne odločitve (ADR)](docs/adr/)
