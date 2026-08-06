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
- **Ograniczenie tego środowiska:** długie procesy w tle (~10+ min) są ubijane
  systemowo, a foreground ma twardy limit 10 min — **pełnego suite (`nx check
  backend` z pełnym `test:fast`, ani `nx test backend` na PostgreSQL) NIE DA SIĘ
  tu doprowadzić do końca.** Zamiast tego uruchamiaj **wąsko dotknięty obszar**
  bezpośrednio, jako pojedynczy kontener: `podman compose run --rm backend pytest
  tests/<obszar> [-p no:cacheprovider]` (bez `--no-deps` = PostgreSQL; z
  `--ds=config.test_settings` = szybka linia SQLite). Uzupełnij to **analizą
  blast-radius** (`git grep` importerów zmienionych funkcji): jeśli jedynym
  konsumentem jest endpoint pokryty przechodzącym plikiem testowym, pełny suite
  nic nie doda. Ruff/black osobno: `podman compose run --rm --no-deps backend sh
  -c "ruff check <pliki> && black --check <pliki>"`.
- Bramka formatu to **`pnpm nx check backend`** (odpala target
  `backend:format:check` = `black --check` w kontenerze). NIE używaj
  `pnpm nx format:check backend` — to wbudowany formatter Nx (prettier z pluginem
  `@ianvs/...`), który na tej maszynie zawsze pada i nie jest bramką backendu.
- Konfiguracja przez zmienne środowiskowe i `apps/backend/.env` (django-environ);
  w korzeniu repozytorium nie ma pliku `.env` i backend go nie czyta. Nigdy nie
  czytaj realnego `.env`, korzystaj z `apps/backend/.env.example`.
- Serwer dev nasłuchuje w kontenerze na 8000, Postgres na 5432. **Kontener dev
  nie łapie zmian kodu auto-reloadem w tym środowisku** — po zmianie backendu, a
  przed QA w przeglądarce, wykonaj `podman compose restart backend` (baza w
  osobnym kontenerze, seed zostaje), inaczej odpowiedź bez nowych pól wywali Zod
  na webie w mylący error-state.
- **Backend słucha na `http://127.0.0.1:8000`** — tak publikuje go komitowany
  `docker-compose.yml` i tego portu używają skrypty QA.
- **Jeśli 8000 przestanie odpowiadać z hosta na Windows**, sprawdź najpierw
  `netsh interface portproxy show all`. Wpis `0.0.0.0:8000 → 127.0.0.1:8000`
  jest pętlą na samą siebie: zajmuje port (przez `svchost`/`iphlpsvc`), więc
  publish podmana nie wstaje, a żądania trafiają w pustkę. Usuwa go
  `netsh interface portproxy delete v4tov4 listenaddress=0.0.0.0 listenport=8000`
  z uprawnieniami administratora — **krok człowieka**. Regułę potrafi dodać
  Docker Desktop albo WSL przy aktualizacji, więc może wrócić.
