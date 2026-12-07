---
name: nova-api-koncna-tocka
description: Uporabi, ko dodajaš nov REST endpoint v backend (npr. GET /api/skupine/{id}/povzetek). Vodi skozi preverjanje dostopa, DTO, storitev, kontroler, teste in specifikacijo ter na koncu požene lint in teste. Uporabi tudi, ko spreminjaš obstoječ endpoint, če to pomeni novo poslovno logiko.
user-invocable: true
---

# Nova API končna točka

## Postopek

1. **Kontekst:** preberi ustrezno uporabniško zgodbo v `docs/05-uporabniske-zgodbe.md` (US-xx in acceptance criteria), `docs/03-podatkovni-model.md` in po potrebi ADR-je v `docs/adr/`. Če gre za novo funkcionalnost, najprej ustvari `docs/specs/NNN-<ime>/{spec.md,plan.md,tasks.md}` (NNN = naslednja prosta številka).
2. **DTO** v `backend/Dto/`: odgovor je `record` (npr. `public record MesecniPovzetekDto(...)`), zahtevek je razred z `System.ComponentModel.DataAnnotations` (glej `NovStrosekZahtevek.cs`).
3. **Poslovna logika** v `backend/Domain/` kot čista statična metoda (npr. `MesecniPovzetek.Izracunaj(...)`), če gre za izračun — mora biti testirljiva brez baze. Dostop do podatkov gre v `backend/Services/` (nov razred storitve, po potrebi razširi obstoječo).
4. **Registracija storitve** v `backend/Program.cs`: `builder.Services.AddScoped<XxxService>();`
5. **Kontroler** v `backend/Controllers/`: če endpoint pripada skupini, nasledi `SkupinaControllerBase` in uporabi vzorec:

   ```csharp
   [ApiController]
   [Route("api/skupine/{id:int}/povzetek")]
   public class PovzetekController(DostopService dostop, PovzetkiService povzetki) : SkupinaControllerBase
   {
       [HttpGet]
       [ProducesResponseType<MesecniPovzetekDto>(StatusCodes.Status200OK)]
       [ProducesResponseType(StatusCodes.Status401Unauthorized)]
       [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
       [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
       public async Task<IActionResult> Mesecni(int id, [FromQuery] int? leto, [FromQuery] int? mesec)
       {
           if (!PreberiUporabnikId(out var uporabnikId)) return Unauthorized();
           var rezultat = await dostop.PreveriAsync(uporabnikId, id);
           if (rezultat.Stanje != StanjeDostopa.Uspeh) return OdgovorZaDostop(rezultat.Stanje);
           return Ok(await povzetki.MesecniAsync(id, leto ?? ..., mesec ?? ..., rezultat.Clanstvo!));
       }
   }
   ```

   Zaščita endpointov z JWT je že globalna (fallback policy v `Program.cs`); uloge preverjaj z `dostop.PreveriAsync(uporabnikId, id, Vloge.Skrbnik, ...)`, če je treba.
6. **Testi** v `backend.tests/XxxTests.cs` (xUnit): en razred na funkcionalnost, tabele primerov prek `[Theory]`/`[Fact]`, imena `Kaj_SoPogoji_TorejRezultat`. Domain logiko testiraj brez baze (glej `IzracunStanjTests.cs`).
7. **Preveri** (obvezno, ukazi iz AGENTS.md):
   ```bash
   dotnet format                              # popravi slog
   dotnet format --verify-no-changes          # mora biti zelen
   dotnet test backend.tests -c Release
   ```
   Če endpoint kliče frontend, dodaj še funkcijo v ustrezen `frontend/src/api/*.js` in poženi `cd frontend && npm run lint`.
