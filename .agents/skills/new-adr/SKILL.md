---
name: new-adr
description: Use when making an architectural decision with long-term consequences (technology choice, architectural pattern, data model, security mechanism). Creates a new ADR in docs/adr/ following the existing template and style.
user-invocable: true
---

# New ADR (architecture decision record)

## Procedure

1. Read the existing decisions in `docs/adr/0001`–`0007` and the template `docs/adr/adr-template.md`. If the decision is already covered by an existing ADR, amend that one instead of creating a new file.
2. Create `docs/adr/NNNN-short-description.md`, where `NNNN` is the next free number (current highest + 1) and the description is kebab-case (e.g. `0008-...`).
3. Fill in the template (in Slovenian, matching the existing ADRs):
   - **Kontekst in opis problema** — 2–3 sentences or a short story; the problem may be phrased as a question.
   - **Obravnavane možnosti** — bullet list of the option titles.
   - **Izid odločitve** — the chosen option and the justification.
   - **Posledice** — good/bad (at least one positive and one negative consequence).
4. Check consistency with the previous ADRs (e.g. ADR-0001 separate frontend/backend, ADR-0006 state is computed, not stored).
5. Reference the new ADR in the feature spec (`docs/specs/NNN-*/spec.md`) if the decision affects that feature.

## Title example

```markdown
# 0008-Summaries-are-computed-on-request-and-not-stored
```
