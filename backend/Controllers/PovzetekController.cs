using Delez.Api.Dto;
using Delez.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace Delez.Api.Controllers;

[ApiController]
[Route("api/skupine/{id:int}/povzetek")]
public class PovzetekController(DostopService dostop, PovzetkiService povzetki) : SkupinaControllerBase
{
    [HttpGet]
    [ProducesResponseType<MesecniPovzetekDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Mesecni(int id, [FromQuery] int? leto, [FromQuery] int? mesec)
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

        var zdaj = DateOnly.FromDateTime(DateTime.Today);
        var izbranoLeto = leto ?? zdaj.Year;
        var izbranMesec = mesec ?? zdaj.Month;

        if (izbranMesec is < 1 or > 12)
        {
            ModelState.AddModelError("mesec", "Mesec mora biti med 1 in 12");
        }

        if (izbranoLeto is < 1 or > 9999)
        {
            ModelState.AddModelError("leto", "Leto mora biti med 1 in 9999");
        }

        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        return Ok(await povzetki.MesecniAsync(id, izbranoLeto, izbranMesec, rezultat.Clanstvo!));
    }
}
