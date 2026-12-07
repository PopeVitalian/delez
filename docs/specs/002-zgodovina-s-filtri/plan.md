# Plan 002 — Zgodovina s filtriranjem

Razvoj poteka po specifikacijskem toku (spec.md → plan.md → tasks.md) in skillu `new-api-endpoint`.

1. `backend/Dto/ZgodovinaVnosDto.cs` — `record ZgodovinaVnosDto(int Id, string Vrsta, DateOnly Datum, string? Opis, decimal Znesek, int PlacnikId, string PlacnikIme, int? PrejemnikId, string? PrejemnikIme, decimal? MojDelez)`.
2. `backend/Domain/Zgodovina.cs` — čista statična metoda `Izracunaj(stroski, nakazila, imenaClanov, od, do, clanId, mojeClanstvoId)`: združi oba seznama, filtrira (obdobje je vključno z mejama; `clanId` velja za plačnika, prejemnika ali deležnika), uredi po datumu padajoče (nato vrsta, nato id), izračuna `mojDelez`. Testirljivo brez baze.
3. `backend/Services/ZgodovinaService.cs` — potegne člane, stroške (z deleži) in nakazila iz EF, pokliče domeno; registracija v `Program.cs`.
4. `backend/Controllers/ZgodovinaController.cs` — `GET api/skupine/{id:int}/zgodovina` s `[FromQuery] DateOnly? od, DateOnly? do, int? clanId`; dostop prek `SkupinaControllerBase` + `DostopService.PreveriAsync` (vsaka vloga); 400 če `od > do`.
5. `backend.tests/ZgodovinaTests.cs` — xUnit testi domene (obdobje z mejama, filter po članu, vrstni red, mojDelez).
6. `frontend/src/api/skupine.js` — `pridobiZgodovino(id, { od, do, clanId })`.
7. Preverjanje: `dotnet format --verify-no-changes`, `dotnet test backend.tests -c Release`, `cd frontend && npm run lint`.

## Arhitekturne odločitve

- Zgodovina se sestavi ob klicu iz obstoječih tabel (skladno z ADR-0006); brez nove migracije, brez novega ADR-ja.
