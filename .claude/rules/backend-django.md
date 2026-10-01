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
  A permission key is read only through `has_school_permission` (a membership)
  or `has_work_permission` (a raw mapping), never `permissions.get(...)`; who
  teaches comes from `get_school_teaching_instructors` and the instructor a
  request acts for from `resolve_teaching_instructor`.
- A change to an endpoint, a serializer, a response shape, an error or a
  permission goes through the `drively-api-contract` skill (its consumers are
  web and mobile).
- **A shared serializer base or mixin carries no docstring.** drf-spectacular
  walks the MRO for one and writes it into the OpenAPI `description` of every
  subclass that has none of its own, so extracting a documented base silently
  changes the schema of each serializer built on it; put the reason in a `#`
  comment instead. DRF also lists a base's declared fields before the class's
  own, so a plain `Serializer` (no `Meta.fields`) reorders its keys when fields
  move into a base. Prove a serializer refactor by diffing each field's `repr`
  and the generated components (`SchemaGenerator().get_schema(...)`) before
  and after.
- Tests: pytest in the Podman Compose container. From the main checkout,
  `pnpm nx check backend` (ruff, black, migration drift, the fast SQLite tests) and
  `pnpm nx test backend` (full PostgreSQL). From an isolated worktree, only the
  `scripts/claude/backend-worktree-check.ps1` / `.sh` wrapper.
- **Time and the 10-minute foreground cap:** `pytest.ini` runs every lane on
  six xdist workers with work stealing (`-n 6 --dist worksteal`), and the full
  PostgreSQL lane takes about 9 min this way (2026-09-06; the numbers behind the
  six are in `docs/development/testing.md`). That is under the cap with little
  to spare, so **run a full lane in the background with the output redirected
  to a file** (`> "$TEMP/pytest.log" 2>&1`, never through `tail`, which keeps
  the last lines and loses every failure but one). Two PostgreSQL runs at once
  collide on the per-worker test database names, so start the second only
  after the first has finished. While iterating, run the **narrow area you
  touched**, directly, as a single container: `podman compose run --rm backend
  pytest -n 0 tests/<area> [-p no:cacheprovider]` (`-n 0` keeps one process,
  which is faster than six on PostgreSQL for one file because each worker
  migrates its own database; without `--no-deps` you get PostgreSQL; with
  `--ds=config.test_settings` you get the fast SQLite lane). Pair that with a
  **blast-radius analysis** (`git grep` for
  importers of the functions you changed): if the only consumer is an endpoint
  covered by a test file that passes, the full suite adds nothing. Ruff and
  black separately: `podman compose run --rm --no-deps backend sh -c "ruff check
  <files> && black --check <files>"`.
- A text field declared by hand on a serializer that parses a request takes its
  column's `max_length`, which ModelSerializer copies only for fields it builds;
  without it a long value is a PostgreSQL error and a 500.
  `tests/test_serializer_text_limits.py` enforces it.
- A ruff exception is `# noqa: CODE` on the flagged line with the reason in a
  comment above it: black moves a trailing reason onto the closing line of a
  call it wraps, and the `noqa` stops applying. An `S` finding is reviewed, not
  silenced: the reason says why the input cannot come from a request.
- mypy runs inside `check`. A serializer field named like a `Field` or
  `Serializer` attribute (`label`, `source`, `required`, `data`, `fields`) takes
  `# type: ignore[assignment]`: DRF lifts declared fields off the class, which
  the stubs cannot see. A value set by `annotate` or `Prefetch(to_attr=...)` takes
  `# type: ignore[attr-defined]` where it is read, with the reason above it.
  Anything else is narrowed, and `fk_id` checks become `fk` checks, which narrow.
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
