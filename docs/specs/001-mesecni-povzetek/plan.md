# Plan 001 — Mesečni povzetek

Razvoj poteka po specifikacijskem toku (spec.md → plan.md → tasks.md) in skillu `new-api-endpoint` (`.agents/skills/new-api-endpoint/SKILL.md`).

1. `backend/Dto/MesecniPovzetekDto.cs` — `record MesecniPovzetekDto(int Leto, int Mesec, decimal Skupaj, List<ClanPovzetekDto> Clani)` in `record ClanPovzetekDto(int ClanstvoId, string Ime, string Email, decimal Placano, decimal Delezi)`.
2. `backend/Domain/MesecniPovzetek.cs` — čista statična metoda `Izracunaj(clanstvaIds, stroski, leto, mesec)`, ki prešteje samo stroške iz izbranega meseca (testirljivo brez baze).
3. `backend/Services/PovzetkiService.cs` — potegne člane in stroške skupine iz EF, pokliče domeno; omejen član dobi samo svoj vnos. Registracija v `backend/Program.cs` (`AddScoped<PovzetkiService>()`).
4. `backend/Controllers/PovzetekController.cs` — `GET api/skupine/{id:int}/povzetek`, dostop prek `SkupinaControllerBase` + `DostopService.PreveriAsync`, privzeta mesec = tekoči, validacija `mesec` 1–12.
5. `backend.tests/MesecniPovzetekTests.cs` — xUnit testi domenske logike.
6. `frontend/src/api/skupine.js` — `pridobiMesecniPovzetek(id, leto, mesec)`.
7. Preverjanje: `dotnet format --verify-no-changes`, `dotnet test backend.tests -c Release`, `cd frontend && npm run lint`.

## Arhitekturne odločitve

- Povzetek se izračuna ob klicu in se ne shranjuje (skladno z ADR-0006); brez nove migracije.
- Brez novega ADR-ja: odločitev sledi obstoječim ADR-jem (ADR-0002, ADR-0006).
