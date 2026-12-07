# delez-mcp-server

MCP strežnik (uradni TypeScript SDK, stdio transport), prek katerega kodirni agent **uporablja aplikacijo Delež** prek njenega obstoječega REST API-ja — ne le piše kode zanjo.

## Zahteve in zagon

```bash
cd mcp-server
npm install
npm run build        # tsc → dist/

# konfiguracija prek okoljskih spremenljivk (nikoli v repozitoriju — glej .env.example)
export DELEZ_API_URL=http://localhost:5000/api   # lokalni backend; produkcija: https://delez-api.onrender.com/api
export DELEZ_AGENT_EMAIL=...                      # ločen račun za agenta
export DELEZ_AGENT_PASSWORD=...

npm start            # stdio strežnik (node dist/index.js)
```

## Lokalni zagon z Dockerjem (preverjeno end-to-end)

```bash
# 1) baza prek Docker Compose iz korena repozitorija (če je 5432 zaseden, uporabi POSTGRES_PORT)
POSTGRES_PORT=5433 docker compose up -d      # delez-db mora kazati "healthy"

# 2) migracije + backend; če je host port baze drugačen kot 5432, ga sporoči prek okoljske spremenljivke
export ConnectionStrings__Privzeta="Host=localhost;Port=5433;Database=delez;Username=delez;Password=delez"
dotnet ef database update --project backend
dotnet run --project backend                  # API na http://localhost:5000

# 3) račun agenta in MCP strežnik
curl -X POST http://localhost:5000/api/auth/registracija -H 'Content-Type: application/json' \
  -d '{"ime":"MCP agent","email":"mcp-agent@lokalno.si","geslo":"AgentGeslo123!"}'
cd mcp-server && npm install && npm run build
DELEZ_API_URL=http://localhost:5000/api DELEZ_AGENT_EMAIL=mcp-agent@lokalno.si DELEZ_AGENT_PASSWORD='AgentGeslo123!' npm run demo
```

Preverjeno lokalno: `docker compose up -d` (PostgreSQL 18, healthy), migracije, backend na `:5000`, registracija agenta (201) in demo (`npm run demo`) — `add_expense` uspešno ustvari strošek, `get_expenses`/`get_history` ga potrdita (read-after-write prek MCP).

Ločen račun za agenta ustvarite enkrat prek obstoječe registracije:

```bash
curl -X POST "$DELEZ_API_URL/auth/registracija" -H 'Content-Type: application/json' \
  -d '{"ime":"MCP agent","email":"'$DELEZ_AGENT_EMAIL'","geslo":"'$DELEZ_AGENT_PASSWORD'"}'
```

Strežnik se ob prvem klicu sam prijavi (`POST /auth/prijava`) in si zapomni JWT; ob 401 se prijavi znova.

## Registracija pri agentu

- `.mcp.json` (repo) vsebuje vnos `delez` (command `node mcp-server/dist/index.js`, env `${DELEZ_*}`).
- V Mistral Vibe je enakovredno v `.vibe/config.toml` (`[[mcp_servers]] name = "delez"`); spremenljivke `DELEZ_*` dajte v `~/.vibe/.env` ali izvozite v lupino.

## Orodja (tools)

Vsako orodje ima opis, JSON shemo argumentov (`inputSchema`) in validacijo vhodnih podatkov (tip, obseg, datum YYYY-MM-DD, znesek > 0 z največ 2 decimalkama, ...).

| Orodje | Vrsta | Klic API | Opis |
| --- | --- | --- | --- |
| `list_groups` | read | `GET /skupine` | skupine prijavljenega uporabnika |
| `get_group` | read | `GET /skupine/{id}` | podrobnosti skupine |
| `list_members` | read | `GET /skupine/{id}/clani` | člani skupine |
| `get_expenses` | read | `GET /skupine/{id}/stroski` | stroški skupine |
| `get_balances` | read | `GET /skupine/{id}/stanja` | stanja članov |
| `get_history` | read | `GET /skupine/{id}/zgodovina?od&do&clanId` | zgodovina s filtri (US-14) |
| `add_expense` | **write** | `POST /skupine/{id}/stroski` | nov strošek (opis, znesek, datum, placnikId, claniIds) |
| `add_payment` | **write** | `POST /skupine/{id}/nakazila` | novo nakazilo (placnikId, prejemnikId, znesek, datum) |

## Viri (resources)

| URI | Vsebina |
| --- | --- |
| `delez://podatkovni-model` | `docs/03-podatkovni-model.md` — podatkovni model aplikacije |
| `delez://api-pregled` | seznam REST endpointov backenda |

## Primer uporabe z agentom

`npm run demo` zažene `examples/demo.mjs`: ta zažene strežnik prek stdio in izvede nalogo z več klici orodij (branje + pisanje) prek JSON-RPC. Preizkušeno proti produkcijskemu API-ju (`https://delez-api.onrender.com/api`) z namenskim računom agenta in demo skupino »MCP demo (agent)«:

```
# tools/list → 8 orodij: list_groups, get_group, list_members, get_expenses, get_balances, get_history, add_expense, add_payment
> tools/call list_groups {}            → [{ "id": 2, "ime": "MCP demo (agent)", "vloga": "skrbnik", "stanje": 0 }]
> tools/call get_group {"groupId":2}   → { "id": 2, ..., "clanstvoId": 2 }
> tools/call add_expense {"groupId":2,"opis":"Demo strošek prek MCP (agent)","znesek":42.5,"datum":"2026-12-07","placnikId":2,"claniIds":[2]}
                                       → { "id": 2, "opis": "Demo strošek prek MCP (agent)", "znesek": 42.5, ... }   (WRITE uspešen)
> tools/call get_expenses {"groupId":2} → [ { "id": 2, "opis": "Demo strošek prek MCP (agent)", ... } ]              (read-after-write potrjen)
> tools/call get_history {"groupId":2,"od":"2026-12-01","do":"2026-12-31"} → [ { "vrsta": "strosek", ... } ]
> resources/read delez://podatkovni-model → 2863 znakov
```

Enakovreden poziv agentu: *"Prek MCP strežnika delez poišči mojo skupino 'MCP demo (agent)', vanjo dodaj strošek 42,50 € z današnjim datumom in mi nato izpiši vse stroške in stanja skupine."*

## Varnost

Poverilnice agenta (`DELEZ_AGENT_EMAIL`, `DELEZ_AGENT_PASSWORD`) se berejo **samo iz okoljskih spremenljivk** (`.env` je zaradi root `.gitignore` izključen iz repozitorija; glej `.env.example`). Račun agenta ima v aplikaciji samo pravice, ki jih ima vsak uporabnik (svoje skupine).
