using Delez.Api.Data;
using Delez.Api.Domain;
using Delez.Api.Dto;
using Delez.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Delez.Api.Services;

public class PovzetkiService(DelezDbContext db)
{
    public async Task<MesecniPovzetekDto> MesecniAsync(int skupinaId, int leto, int mesec, Clanstvo moje)
    {
        var clani = await db.Clanstva
            .AsNoTracking()
            .Where(c => c.SkupinaId == skupinaId)
            .Select(c => new { c.Id, c.Uporabnik.Ime, c.Uporabnik.Email })
            .ToListAsync();

        var stroski = await db.Stroski
            .AsNoTracking()
            .Where(s => s.SkupinaId == skupinaId)
            .Include(s => s.Delezi)
            .ToListAsync();

        var (skupaj, povzetki) = MesecniPovzetek.Izracunaj(clani.Select(c => c.Id), stroski, leto, mesec);

        var izpis = clani
            .Where(c => moje.Vloga != Vloge.Omejen || c.Id == moje.Id)
            .OrderBy(c => c.Ime)
            .ThenBy(c => c.Email)
            .Select(c => new ClanPovzetekDto(c.Id, c.Ime, c.Email, povzetki[c.Id].Placano, povzetki[c.Id].Delezi))
            .ToList();

        return new MesecniPovzetekDto(leto, mesec, skupaj, izpis);
    }
}
