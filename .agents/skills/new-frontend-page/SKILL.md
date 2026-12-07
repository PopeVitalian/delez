---
name: new-frontend-page
description: Use when adding a new page (view) or a larger component to the frontend (Vue 3 + Vuetify + Pinia). Walks through the API function, the view, the route, and lint/build. Also use for a new dialog when it cannot be shared through an existing component.
user-invocable: true
---

# New page or component (frontend)

## Procedure

1. **API call** in the appropriate `frontend/src/api/<group>.js` via the shared axios client (JWT), e.g.:

   ```js
   export function pridobiMesecniPovzetek(id, leto, mesec) {
     return odjemalec.get(`/skupine/${id}/povzetek`, { params: { leto, mesec } })
   }
   ```

2. **View** in `frontend/src/views/<Name>View.vue`: `<script setup>`, Slovenian variable/function names, state with `ref`, loading in `onMounted`, errors into a `napaka` variable shown with `v-alert`; use Vuetify components (`v-container`, `v-btn`, `v-data-table`, `v-dialog`, ...). Put state shared by several views into a Pinia store in `src/stores/`.
3. **Route** in `frontend/src/router/index.js`: import the view and add a route object (kebab-case route name, e.g. `name: 'monthly-summary'`); protect it with `meta: { zahtevaPrijavo: true }` if that guard exists.
4. Match the wireframes in `docs/wireframes/` and the user story in `docs/05-uporabniske-zgodbe.md` — check them before you start.
5. **Verify** (mandatory — commands from AGENTS.md):
   ```bash
   cd frontend && npm run lint && npm run build
   ```
