# Spec 002 — Zgodovina s filtriranjem (US-14)

## Cilj

Član skupine pregleda skupno zgodovino stroškov in nakazil v enem seznamu, filtrirano po obdobju in/ali članu (US-14, glej `docs/05-uporabniske-zgodbe.md`).

## Obseg

- Backend: nov endpoint `GET /api/skupine/{id}/zgodovina?od=YYYY-MM-DD&do=YYYY-MM-DD&clanId=<id>`.
- Brez nove migracije (beremo `Stroski`, `DeleziStroskov`, `Nakazila`, `Clanstva`).
- Frontend: samo API funkcija `pridobiZgodovino` v `frontend/src/api/skupine.js`.

## Acceptance criteria (iz US-14)

1. Seznam vsebuje stroške in nakazila skupine, urejen po datumu padajoče (pri istem datumu deterministično po vrsti in id).
2. Vsak vnos ima: datum, vrsto (`strosek`/`nakazilo`), opis (pri strošku), znesek, plačnika (id + ime), pri nakazilu tudi prejemnika (id + ime), pri strošku pa še `mojDelez` (delež prijavljenega člana).
3. Filter `od`/`do` je meja vključena; če sta oba podana, mora veljati `od <= do`, sicer 400.
4. Filter `clanId` pokaže samo vnose, kjer je izbrani član plačnik, prejemnik ali ima delež.

## Odgovor (200 OK)

```json
[
  {
    "id": 12, "vrsta": "strosek", "datum": "2026-11-20", "opis": "Bencin",
    "znesek": 45.00, "placnikId": 3, "placnikIme": "Ana",
    "prejemnikId": null, "prejemnikIme": null, "mojDelez": 15.00
  },
  {
    "id": 4, "vrsta": "nakazilo", "datum": "2026-11-18", "opis": null,
    "znesek": 20.00, "placnikId": 5, "placnikIme": "Boris",
    "prejemnikId": 3, "prejemnikIme": "Ana", "mojDelez": null
  }
]
```

## Napake

- 401 brez JWT, 403 če uporabnik ni član skupine, 404 če skupina ne obstaja (isti vzorec kot ostali endpointi).
- 400 (`ValidationProblemDetails`), če `od > do` ali če `clanId` ni član skupine.
