using Delez.Api.Domain;
using Delez.Api.Models;
using Xunit;

namespace Delez.Tests;

public class MesecniPovzetekTests
{
    private static Strosek Strosek(int placnikId, decimal znesek, DateOnly datum, params (int clanstvoId, decimal znesek)[] delezi) =>
        new()
        {
            PlacnikId = placnikId,
            Znesek = znesek,
            Datum = datum,
            Delezi = delezi
                .Select(d => new DelezStroska { ClanstvoId = d.clanstvoId, Znesek = d.znesek })
                .ToList()
        };

    [Fact]
    public void BrezStroskov_JeSkupajNicla_InVsiClaniNaNicli()
    {
        var (skupaj, povzetki) = MesecniPovzetek.Izracunaj([1, 2], [], 2026, 11);

        Assert.Equal(0m, skupaj);
        Assert.Equal(0m, povzetki[1].Placano);
        Assert.Equal(0m, povzetki[1].Delezi);
        Assert.Equal(0m, povzetki[2].Placano);
        Assert.Equal(0m, povzetki[2].Delezi);
    }

    [Fact]
    public void UpostevaSeSamoIzbranMesecInLeto()
    {
        var stroski = new[]
        {
            Strosek(1, 100.00m, new DateOnly(2026, 11, 15), (1, 50.00m), (2, 50.00m)),
            Strosek(2, 40.00m, new DateOnly(2026, 10, 31), (2, 40.00m)),
            Strosek(2, 60.00m, new DateOnly(2026, 12, 1), (2, 60.00m)),
            Strosek(1, 10.00m, new DateOnly(2025, 11, 15), (1, 10.00m)),
        };

        var (skupaj, povzetki) = MesecniPovzetek.Izracunaj([1, 2], stroski, 2026, 11);

        Assert.Equal(100.00m, skupaj);
        Assert.Equal(100.00m, povzetki[1].Placano);
        Assert.Equal(50.00m, povzetki[1].Delezi);
        Assert.Equal(0m, povzetki[2].Placano);
        Assert.Equal(50.00m, povzetki[2].Delezi);
    }

    [Fact]
    public void MejnaDnevaMeseca_StaVkljucena()
    {
        var stroski = new[]
        {
            Strosek(1, 10.00m, new DateOnly(2026, 11, 1), (1, 10.00m)),
            Strosek(1, 20.00m, new DateOnly(2026, 11, 30), (1, 20.00m)),
        };

        var (skupaj, povzetki) = MesecniPovzetek.Izracunaj([1], stroski, 2026, 11);

        Assert.Equal(30.00m, skupaj);
        Assert.Equal(30.00m, povzetki[1].Placano);
        Assert.Equal(30.00m, povzetki[1].Delezi);
    }

    [Fact]
    public void VecStroskov_SeSestejejoPoClanih()
    {
        var stroski = new[]
        {
            Strosek(1, 90.00m, new DateOnly(2026, 11, 5), (1, 30.00m), (2, 30.00m), (3, 30.00m)),
            Strosek(2, 30.00m, new DateOnly(2026, 11, 20), (2, 15.00m), (3, 15.00m)),
        };

        var (skupaj, povzetki) = MesecniPovzetek.Izracunaj([1, 2, 3], stroski, 2026, 11);

        Assert.Equal(120.00m, skupaj);
        Assert.Equal(90.00m, povzetki[1].Placano);
        Assert.Equal(30.00m, povzetki[1].Delezi);
        Assert.Equal(30.00m, povzetki[2].Placano);
        Assert.Equal(45.00m, povzetki[2].Delezi);
        Assert.Equal(0m, povzetki[3].Placano);
        Assert.Equal(45.00m, povzetki[3].Delezi);
    }
}
