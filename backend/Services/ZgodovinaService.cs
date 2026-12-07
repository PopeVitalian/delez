using Delez.Api.Data;
using Delez.Api.Domain;
using Delez.Api.Dto;
using Microsoft.EntityFrameworkCore;

namespace Delez.Api.Services;

public class ZgodovinaService(DelezDbContext db)
{
    public async Task<List<ZgodovinaVnosDto>> SeznamAsync(
        int skupinaId,
        DateOnly? od,
        DateOnly? doDatum,
        int? clanId,
        int mojeClanstvoId)
    {
        var imenaClanov = await db.Clanstva
            .AsNoTracking()
            .Where(c => c.SkupinaId == skupinaId)
            .Select(c => new { c.Id, c.Uporabnik.Ime })
            .ToDictionaryAsync(c => c.Id, c => c.Ime);

        var stroski = await db.Stroski
            .AsNoTracking()
            .Where(s => s.SkupinaId == skupinaId)
            .Include(s => s.Delezi)
            .ToListAsync();

        var nakazila = await db.Nakazila
            .AsNoTracking()
            .Where(n => n.SkupinaId == skupinaId)
            .ToListAsync();

        return Zgodovina.Izracunaj(stroski, nakazila, imenaClanov, od, doDatum, clanId, mojeClanstvoId)
            .Select(v => new ZgodovinaVnosDto(
                v.Id, v.Vrsta, v.Datum, v.Opis, v.Znesek,
                v.PlacnikId, v.PlacnikIme, v.PrejemnikId, v.PrejemnikIme, v.MojDelez))
            .ToList();
    }
}
