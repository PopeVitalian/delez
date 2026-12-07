using Delez.Api.Models;

namespace Delez.Api.Domain;

public record ZgodovinaVnos(
    int Id,
    string Vrsta,
    DateOnly Datum,
    string? Opis,
    decimal Znesek,
    int PlacnikId,
    string PlacnikIme,
    int? PrejemnikId,
    string? PrejemnikIme,
    decimal? MojDelez);

public static class Zgodovina
{
    public const string VrstaStrosek = "strosek";
    public const string VrstaNakazilo = "nakazilo";

    public static List<ZgodovinaVnos> Izracunaj(
        IEnumerable<Strosek> stroski,
        IEnumerable<Nakazilo> nakazila,
        IReadOnlyDictionary<int, string> imenaClanov,
        DateOnly? od,
        DateOnly? doDatum,
        int? clanId,
        int mojeClanstvoId)
    {
        var vnosi = new List<ZgodovinaVnos>();

        foreach (var s in stroski)
        {
            if (!VObdobju(s.Datum, od, doDatum))
            {
                continue;
            }

            if (clanId is { } c && s.PlacnikId != c && !s.Delezi.Any(d => d.ClanstvoId == c))
            {
                continue;
            }

            vnosi.Add(new ZgodovinaVnos(
                s.Id,
                VrstaStrosek,
                s.Datum,
                s.Opis,
                s.Znesek,
                s.PlacnikId,
                imenaClanov.GetValueOrDefault(s.PlacnikId) ?? string.Empty,
                null,
                null,
                s.Delezi
                    .Where(d => d.ClanstvoId == mojeClanstvoId)
                    .Select(d => (decimal?)d.Znesek)
                    .FirstOrDefault()));
        }

        foreach (var n in nakazila)
        {
            if (!VObdobju(n.Datum, od, doDatum))
            {
                continue;
            }

            if (clanId is { } c && n.PlacnikId != c && n.PrejemnikId != c)
            {
                continue;
            }

            vnosi.Add(new ZgodovinaVnos(
                n.Id,
                VrstaNakazilo,
                n.Datum,
                null,
                n.Znesek,
                n.PlacnikId,
                imenaClanov.GetValueOrDefault(n.PlacnikId) ?? string.Empty,
                n.PrejemnikId,
                imenaClanov.GetValueOrDefault(n.PrejemnikId),
                null));
        }

        return vnosi
            .OrderByDescending(v => v.Datum)
            .ThenByDescending(v => v.Vrsta)
            .ThenByDescending(v => v.Id)
            .ToList();
    }

    private static bool VObdobju(DateOnly datum, DateOnly? od, DateOnly? doDatum) =>
        (od is null || datum >= od) && (doDatum is null || datum <= doDatum);
}
