namespace Delez.Api.Dto;

public record ZgodovinaVnosDto(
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
