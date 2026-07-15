---
name: drively-backend
description: Use when implementing or modifying Drively backend behavior in Django - models, services, selectors, DRF views, management commands, or container config in apps/backend. Gives the layered implementation procedure and container verification path.
allowed-tools: Read, Grep, Glob, Bash, PowerShell, Agent(drively-scout)
---
# Drively backend

Procedura implementacji zmiany backendu:

1. Zlokalizuj właściwą warstwę: widok DRF (`apps/backend/apps/<domain>/api`),
   serializer, serwis/selektor, model. Logika domenowa trafia do serwisu,
   nie do widoku ani serializera.
2. Jeśli zmiana dotyka endpointu, serializera, statusu lub uprawnienia —
   najpierw wykonaj `drively-api-contract`; jeśli dotyka danych szkoły —
   `drively-school-permissions`.
3. Jeśli zmieniasz model — wykonaj `drively-migrations` przed commitem.
4. Napisz test razem z zachowaniem, w `apps/backend/tests/<area>/`, używając
   helperów z `tests/helpers/`.
5. Weryfikacja iteracyjna: pojedynczy plik pytest, potem pełna szybka linia.
   - główny checkout: `pnpm nx check backend`, przy ryzyku bazodanowym
     `pnpm nx test backend`;
   - izolowany worktree: `scripts/claude/backend-worktree-check.ps1 test-fast <ścieżka pytest>`
     (Windows) lub `scripts/claude/backend-worktree-check.sh` (Unix),
     finalnie lane `check`.
6. Kontenery: compose `drively-backend` wystawia backend na 8000 i Postgres
   na 5432; smoke konfiguracji to
   `podman compose --project-directory apps/backend -f apps/backend/docker-compose.yml config --services`.

Przykład wejścia: "dodaj pole `cancelled_reason` do lekcji i zwróć je w API".
Rezultat: serwis + migracja + serializer + testy uprawnień i kontraktu w jednym
slice, zweryfikowane wrapperem, z aktualizacją `docs/development/api.md`.
