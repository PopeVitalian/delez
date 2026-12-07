# Spec 001 — Mesečni povzetek (US-15)

## Cilj

Član skupine vidi, koliko je skupina porabila v izbranem mesecu in koliko je v tem mesecu plačal / imel deležev vsak posamezen član (US-15, glej `docs/05-uporabniske-zgodbe.md`).

## Obseg

- Samo backend: nov endpoint `GET /api/skupine/{id}/povzetek?leto=YYYY&mesec=MM`.
- Brez nove migracije (beremo samo obstoječe tabele `Stroski`, `DeleziStroskov`, `Clanstva`).
- Frontend: samo API funkcija `pridobiMesecniPovzetek` v `frontend/src/api/skupine.js` (prikaz pozneje).

## Acceptance criteria (iz US-15)

1. Če `leto`/`mesec` nista podana, velja tekoči mesec.
2. `skupaj` je vsota zneskov vseh stroškov skupine z datumom v izbranem mesecu.
3. Za vsakega člana sta podana `placano` (vsota njegovih plačanih stroškov) in `delezi` (vsota njegovih deležev) v izbranem mesecu.
4. Omejen član (`vloga = omejen`) vidi v seznamu `clani` samo svoj vnos.

## Odgovor (200 OK)

```json
{
  "leto": 2026,
  "mesec": 11,
  "skupaj": 150.00,
  "clani": [
    { "clanstvoId": 1, "ime": "Ana", "email": "ana@example.com", "placano": 100.00, "delezi": 50.00 }
  ]
}
```

## Napake

- 401 brez veljavnega JWT, 403 če uporabnik ni član skupine, 404 če skupina ne obstaja (isti vzorec kot ostali endpointi skupine).
- 400 (`ValidationProblemDetails`), če je `mesec` izven 1–12 ali `leto` izven 1–9999.
