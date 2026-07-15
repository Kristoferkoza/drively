---
paths:
  - "apps/backend/**"
---
# Backend (Django 5.2 / DRF)

- Warstwy: `api` (widoki) → serializery → serwisy/selektory → modele. Logika
  domenowa mieszka w serwisach, nie w widokach; opis w
  `docs/development/architecture.md`.
- Uprawnienia panelu szkoły opierają się o `SchoolStaffMembership.permissions`
  i scentralizowane klasy uprawnień (`docs/development/permissions.md`); używaj
  istniejących helperów membership zamiast pisać własne warunki.
- Zmiana endpointu, serializera, kształtu odpowiedzi, błędu lub uprawnienia
  przechodzi przez skill `drively-api-contract` (konsumenci: web i mobile).
- Testy: pytest w kontenerze Podman Compose. Z głównego checkoutu
  `pnpm nx check backend` (ruff + black + szybkie testy SQLite) oraz
  `pnpm nx test backend` (pełny PostgreSQL). Z izolowanego worktree wyłącznie
  wrapper `scripts/claude/backend-worktree-check.ps1` / `.sh`.
- Konfiguracja przez zmienne środowiskowe i root `.env` (django-environ);
  nigdy nie czytaj realnego `.env`, korzystaj z `apps/backend/.env.example`.
- Serwer dev słucha na porcie 8000; Postgres na 5432. Kontenery starego,
  przedmonorepowego projektu również potrafią zajmować port 8000 — zweryfikuj,
  że odpowiadający proces pochodzi z compose `drively-backend`.
