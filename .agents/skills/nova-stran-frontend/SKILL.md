---
name: nova-stran-frontend
description: Uporabi, ko dodajaš novo stran (view) ali večjo komponento v frontend (Vue 3 + Vuetify + Pinia). Vodi skozi API funkcijo, pogled, ruto in lint/build. Uporabi tudi za nov dialog, če ga več pogledov ne more deliti prek obstoječe komponente.
user-invocable: true
---

# Nova stran ali komponenta (frontend)

## Postopek

1. **API klic** v ustrezen `frontend/src/api/<skupina>.js` prek skupnega odjemalca (axios z JWT), npr.:

   ```js
   export function pridobiMesecniPovzetek(id, leto, mesec) {
     return odjemalec.get(`/skupine/${id}/povzetek`, { params: { leto, mesec } })
   }
   ```

2. **Pogled** v `frontend/src/views/<Ime>View.vue`: `<script setup>`, slovenska imena spremenljivk in funkcij, stanje z `ref`, nalaganje z `onMounted`, napake v `napaka` spremenljivko in prikaz z `v-alert`; za obrazec/ tabelo uporabi komponente Vuetify (`v-container`, `v-btn`, `v-data-table`, `v-dialog`, ...). Večkrat uporabljeno stanje daj v Pinia store v `src/stores/`.
3. **Ruta** v `frontend/src/router/index.js`: uvoz pogleda, objekt v `routes` (ime poti kebab-case, npr. `ime: 'mesecni-povzetek'`); zaščita poti prek `meta: { zahtevaPrijavo: true }`, če že obstaja.
4. **Wireframe** ustreza `docs/wireframes/` in uporabniški zgodbi v `docs/05-uporabniske-zgodbe.md` — preveri, preden začneš.
5. **Preveri** (obvezno, ukazi iz AGENTS.md):
   ```bash
   cd frontend && npm run lint && npm run build
   ```
