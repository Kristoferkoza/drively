---
paths:
  - "apps/backend/**"
---
# Backend (Django 5.2 / DRF)

- Layers: `api` (views) → serializers → services/selectors → models. Domain
  logic lives in services, not in views; see
  `docs/development/architecture.md`.
- School panel permissions are built on `SchoolStaffMembership.permissions` and
  the centralised permission classes (`docs/development/permissions.md`). Use
  the existing membership helpers instead of writing your own conditions.
- A change to an endpoint, a serializer, a response shape, an error or a
  permission goes through the `drively-api-contract` skill (its consumers are
  web and mobile).
- Tests: pytest in the Podman Compose container. From the main checkout,
  `pnpm nx check backend` (ruff + black + the fast SQLite tests) and
  `pnpm nx test backend` (full PostgreSQL). From an isolated worktree, only the
  `scripts/claude/backend-worktree-check.ps1` / `.sh` wrapper.
- **A limit of this environment:** the foreground has a hard 10-minute cap and
  the full suite is longer than that (`nx test backend` on PostgreSQL took
  25 min alone on 2026-09-05; `nx run backend:check` runs the whole `test:fast`
  lane and is of the same order), so **run the full suite in the background with
  the output redirected to a file** (`> "$TEMP/pytest.log" 2>&1`, never through
  `tail`, which keeps the last lines and loses every failure but one). A
  background run of that length does complete here; both lanes were measured
  to the end that day. Two PostgreSQL runs at once collide on the test
  database name, so start the second only after the first has finished. While
  iterating, run the **narrow area you touched**, directly, as a single
  container: `podman compose
  run --rm backend pytest tests/<area> [-p no:cacheprovider]` (without
  `--no-deps` you get PostgreSQL; with `--ds=config.test_settings` you get the
  fast SQLite lane). Pair that with a **blast-radius analysis** (`git grep` for
  importers of the functions you changed): if the only consumer is an endpoint
  covered by a test file that passes, the full suite adds nothing. Ruff and
  black separately: `podman compose run --rm --no-deps backend sh -c "ruff check
  <files> && black --check <files>"`.
- The formatting gate is **`pnpm nx check backend`** (it runs the
  `backend:format:check` target, which is `black --check` in the container). Do
  NOT use `pnpm nx format:check backend`: that resolves to Nx's own built-in
  formatter (prettier with the `@ianvs/...` plugin), which always fails on this
  machine and is not the backend gate.
- Configuration comes from environment variables and `apps/backend/.env`
  (django-environ). There is no `.env` in the repository root and the backend
  does not read one. Never read a real `.env`; use
  `apps/backend/.env.example`.
- The dev server listens on 8000 inside the container, Postgres on 5432. **The
  dev container does not pick up code changes through auto-reload in this
  environment**: after changing the backend, and before browser QA, run `podman
  compose restart backend` (the database is a separate container, so the seed
  survives). Skip it and a response without the new fields will fail Zod on web
  and show a misleading error state.
- **The backend listens on `http://127.0.0.1:8000`**: that is how the committed
  `docker-compose.yml` publishes it, and that is the port the QA scripts use.
- **If 8000 stops answering from the host on Windows**, check `netsh interface
  portproxy show all` first. A `0.0.0.0:8000 → 127.0.0.1:8000` entry is a loop
  onto itself: it holds the port (through `svchost`/`iphlpsvc`), so podman's
  publish never comes up and requests hit nothing. It is removed by `netsh
  interface portproxy delete v4tov4 listenaddress=0.0.0.0 listenport=8000` with
  administrator rights, which is a **human step**. Docker Desktop or WSL can add
  the rule back during an update, so it may return.
