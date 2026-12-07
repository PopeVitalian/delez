---
name: nov-adr
description: Uporabi, ko sprejmeš arhitekturno odločitev z dolgoročnimi posledicami (izbira tehnologije, arhitekturni vzorec, podatkovni model, varnostni mehanizem). Ustvari nov ADR v docs/adr/ po obstoječi predlogi in slogu.
user-invocable: true
---

# Nov ADR (arhitekturna odločitev)

## Postopek

1. Preberi obstoječe odločitve v `docs/adr/0001`–`0007` in predlogo `docs/adr/adr-template.md`. Če je odločitev že pokrita z obstoječim ADR, jo tam dopolni namesto novega.
2. Ustvari `docs/adr/NNNN-kratek-opis.md`, kjer je `NNNN` naslednja prosta številka (trenutno najvišja + 1), opis pa kebab-case angleško (npr. `0008-...`).
3. Izpolni predlogo v slovenščini:
   - **Kontekst in opis problema** — 2–3 stavki ali kratka zgodba; problem lahko zapišeš kot vprašanje.
   - **Obravnavane možnosti** — seznam z naslovi možnosti.
   - **Izid odločitve** — izbrana možnost in utemeljitev.
   - **Posledice** — dobro/slabo (vsaj ena pozitivna in ena negativna posledica).
4. Preveri, da odločitev skladna s prejšnjimi ADR-ji (npr. ADR-0001 ločen frontend/backend, ADR-0006 stanje se izračuna, ne shranjuje).
5. Nov ADR omeni v specifikaciji (`docs/specs/NNN-*/spec.md`), če odločitev zadeva tamkajšnjo funkcionalnost.

## Primer naslova

```markdown
# 0008-Povzetke-racunamo-ob-klicu-in-ne-shranjujemo
```
