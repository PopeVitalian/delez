using Delez.Api.Models;

namespace Delez.Api.Domain;

public record ClanPovzetek(int ClanstvoId, decimal Placano, decimal Delezi);

public static class MesecniPovzetek
{
    public static (decimal Skupaj, Dictionary<int, ClanPovzetek>) Izracunaj(
        IEnumerable<int> clanstvaIds,
        IEnumerable<Strosek> stroski,
        int leto,
        int mesec)
    {
        var placano = clanstvaIds.ToDictionary(id => id, _ => 0m);
        var delezi = clanstvaIds.ToDictionary(id => id, _ => 0m);
        var skupaj = 0m;

        foreach (var strosek in stroski)
        {
            if (strosek.Datum.Year != leto || strosek.Datum.Month != mesec)
            {
                continue;
            }

            skupaj += strosek.Znesek;
            Pristej(placano, strosek.PlacnikId, strosek.Znesek);

            foreach (var delez in strosek.Delezi)
            {
                Pristej(delezi, delez.ClanstvoId, delez.Znesek);
            }
        }

        var povzetki = clanstvaIds.ToDictionary(
            id => id,
            id => new ClanPovzetek(id, placano.GetValueOrDefault(id), delezi.GetValueOrDefault(id)));

        return (skupaj, povzetki);
    }

    private static void Pristej(Dictionary<int, decimal> slovar, int clanstvoId, decimal znesek)
    {
        slovar[clanstvoId] = slovar.GetValueOrDefault(clanstvoId) + znesek;
    }
}
