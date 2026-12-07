---
name: new-api-endpoint
description: Use when adding a new REST endpoint to the backend (e.g. GET /api/skupine/{id}/summary). Walks through the access check, DTO, service, controller, tests and spec, and ends with lint + tests. Also use when changing an existing endpoint in a way that adds new business logic.
user-invocable: true
---

# New API endpoint

## Procedure

1. **Context:** read the relevant user story in `docs/05-uporabniske-zgodbe.md` (US-xx and its acceptance criteria), `docs/03-podatkovni-model.md`, and the ADRs in `docs/adr/` if needed. For a new feature, first create the spec `docs/specs/NNN-<name>/{spec.md,plan.md,tasks.md}` (NNN = next free number).
2. **DTO** in `backend/Dto/`: responses are `record`s (e.g. `public record MonthlySummaryDto(...)`), requests are classes with `System.ComponentModel.DataAnnotations` (see `NovStrosekZahtevek.cs`).
3. **Business logic** in `backend/Domain/` as a pure static method (e.g. `MonthlySummary.Calculate(...)`) when it is a calculation — it must be testable without a database. Data access goes into `backend/Services/` (new service class, or extend an existing one).
4. **Register the service** in `backend/Program.cs`: `builder.Services.AddScoped<XxxService>();`
5. **Controller** in `backend/Controllers/`: if the endpoint belongs to a group, extend `SkupinaControllerBase` and follow the pattern:

   ```csharp
   [ApiController]
   [Route("api/skupine/{id:int}/summary")]
   public class SummaryController(DostopService dostop, SummariesService summaries) : SkupinaControllerBase
   {
       [HttpGet]
       [ProducesResponseType<MonthlySummaryDto>(StatusCodes.Status200OK)]
       [ProducesResponseType(StatusCodes.Status401Unauthorized)]
       [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
       [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
       public async Task<IActionResult> Monthly(int id, [FromQuery] int? year, [FromQuery] int? month)
       {
           if (!PreberiUporabnikId(out var uporabnikId)) return Unauthorized();
           var rezultat = await dostop.PreveriAsync(uporabnikId, id);
           if (rezultat.Stanje != StanjeDostopa.Uspeh) return OdgovorZaDostop(rezultat.Stanje);
           return Ok(await summaries.MonthlyAsync(id, year ?? ..., month ?? ..., rezultat.Clanstvo!));
       }
   }
   ```

   JWT protection of endpoints is already global (fallback policy in `Program.cs`); check roles with `dostop.PreveriAsync(uporabnikId, id, Vloge.Skrbnik, ...)` when needed.
   - For a **read endpoint with optional query filters** (e.g. `?od=&do=&clanId=`), bind them with `[FromQuery]` (`DateOnly?`, `int?`), validate the combination in the controller and return `ValidationProblem(ModelState)` with a 400 on invalid input; put the filtering/sorting itself into `backend/Domain/` as a pure method.
6. **Tests** in `backend.tests/XxxTests.cs` (xUnit): one class per feature, `[Fact]`/`[Theory]`, Slovenian test names in the form `Kaj_SoPogoji_TorejRezultat`. Test domain logic without a database (see `IzracunStanjTests.cs`).
7. **Verify** (mandatory — commands from AGENTS.md):
   ```bash
   dotnet format                              # fix style
   dotnet format --verify-no-changes          # must be green
   dotnet test backend.tests -c Release
   ```
   If the frontend calls the endpoint, add a function to the matching `frontend/src/api/*.js` and run `cd frontend && npm run lint`.
