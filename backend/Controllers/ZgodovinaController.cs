using Delez.Api.Dto;
using Delez.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace Delez.Api.Controllers;

[ApiController]
[Route("api/skupine/{id:int}/zgodovina")]
public class ZgodovinaController(DostopService dostop, ZgodovinaService zgodovina) : SkupinaControllerBase
{
    [HttpGet]
    [ProducesResponseType<List<ZgodovinaVnosDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Seznam(
        int id,
        [FromQuery] DateOnly? od,
        [FromQuery(Name = "do")] DateOnly? doDatum,
        [FromQuery] int? clanId)
    {
        if (!PreberiUporabnikId(out var uporabnikId))
        {
            return Unauthorized();
        }

        var rezultat = await dostop.PreveriAsync(uporabnikId, id);
        if (rezultat.Stanje != StanjeDostopa.Uspeh)
        {
            return OdgovorZaDostop(rezultat.Stanje);
        }

        if (od is { } o && doDatum is { } d && o > d)
        {
            ModelState.AddModelError("od", "Začetni datum mora biti pred končnim ali enak");
            return ValidationProblem(ModelState);
        }

        var vnosi = await zgodovina.SeznamAsync(id, od, doDatum, clanId, rezultat.Clanstvo!.Id);
        return Ok(vnosi);
    }
}
