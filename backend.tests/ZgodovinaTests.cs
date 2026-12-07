using Delez.Api.Domain;
using Delez.Api.Models;
using Xunit;

namespace Delez.Tests;

public class ZgodovinaTests
{
    private static readonly Dictionary<int, string> Imena = new()
    {
        [1] = "Ana",
        [2] = "Boris",
        [3] = "Cilka",
    };

    private static Strosek Strosek(int id, int placnikId, decimal znesek, DateOnly datum, params (int clanstvoId, decimal znesek)[] delezi) =>
        new()
        {
            Id = id,
            PlacnikId = placnikId,
            Znesek = znesek,
            Datum = datum,
            Opis = $"Strosek {id}",
            Delezi = delezi
                .Select(d => new DelezStroska { ClanstvoId = d.clanstvoId, Znesek = d.znesek })
                .ToList()
        };

    private static Nakazilo Nakazilo(int id, int placnikId, int prejemnikId, decimal znesek, DateOnly datum) =>
        new() { Id = id, PlacnikId = placnikId, PrejemnikId = prejemnikId, Znesek = znesek, Datum = datum };

    private static (List<Strosek> Stroski, List<Nakazilo> Nakazila) Primeri() =>
    (
        [
            Strosek(1, 1, 90.00m, new DateOnly(2026, 11, 5), (1, 30.00m), (2, 30.00m), (3, 30.00m)),
            Strosek(2, 2, 40.00m, new DateOnly(2026, 11, 20), (2, 40.00m)),
            Strosek(3, 1, 10.00m, new DateOnly(2026, 10, 31), (1, 10.00m)),
        ],
        [
            Nakazilo(4, 2, 1, 20.00m, new DateOnly(2026, 11, 18)),
        ]
    );

    [Fact]
    public void BrezFiltrov_SoVsiVnosiUrejeniPoDatumuPadajoce()
    {
        var (stroski, nakazila) = Primeri();

        var vnosi = Zgodovina.Izracunaj(stroski, nakazila, Imena, null, null, null, mojeClanstvoId: 1);

        Assert.Equal(4, vnosi.Count);
        Assert.Equal([2, 4, 1, 3], vnosi.Select(v => v.Id).ToArray());
        Assert.Equal([Zgodovina.VrstaStrosek, Zgodovina.VrstaNakazilo, Zgodovina.VrstaStrosek, Zgodovina.VrstaStrosek],
            vnosi.Select(v => v.Vrsta).ToArray());
    }

    [Fact]
    public void FilterObdobja_JeVkljucenZMejnimaDnevoma()
    {
        var (stroski, nakazila) = Primeri();

        var vnosi = Zgodovina.Izracunaj(
            stroski, nakazila, Imena,
            od: new DateOnly(2026, 11, 5), doDatum: new DateOnly(2026, 11, 20),
            clanId: null, mojeClanstvoId: 1);

        Assert.Equal([2, 4, 1], vnosi.Select(v => v.Id).ToArray());
    }

    [Fact]
    public void FilterPoClanu_UpostevaPlacnikaDeleznikaInPrejemnika()
    {
        var (stroski, nakazila) = Primeri();

        var zaClana2 = Zgodovina.Izracunaj(stroski, nakazila, Imena, null, null, clanId: 2, mojeClanstvoId: 1);
        Assert.Equal([2, 4, 1], zaClana2.Select(v => v.Id).ToArray());

        var zaClana3 = Zgodovina.Izracunaj(stroski, nakazila, Imena, null, null, clanId: 3, mojeClanstvoId: 1);
        Assert.Equal([1], zaClana3.Select(v => v.Id).ToArray());
    }

    [Fact]
    public void MojDelez_SeIzracunaSamoZaStroskePrijavljenegaClana()
    {
        var (stroski, nakazila) = Primeri();

        var vnosi = Zgodovina.Izracunaj(stroski, nakazila, Imena, null, null, null, mojeClanstvoId: 2);

        var strosek1 = vnosi.Single(v => v.Id == 1);
        Assert.Equal(30.00m, strosek1.MojDelez);
        Assert.Equal("Ana", strosek1.PlacnikIme);
        var nakazilo4 = vnosi.Single(v => v.Id == 4);
        Assert.Null(nakazilo4.MojDelez);
        Assert.Equal("Boris", nakazilo4.PlacnikIme);
        Assert.Equal("Ana", nakazilo4.PrejemnikIme);
    }
}
