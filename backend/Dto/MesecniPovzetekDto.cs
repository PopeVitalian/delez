namespace Delez.Api.Dto;

public record ClanPovzetekDto(int ClanstvoId, string Ime, string Email, decimal Placano, decimal Delezi);

public record MesecniPovzetekDto(int Leto, int Mesec, decimal Skupaj, List<ClanPovzetekDto> Clani);
