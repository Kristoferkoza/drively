---
paths:
  - "apps/backend/**"
---
# Backend (Django 5.2 / DRF)

- Layers: `api` (views) → serializers → services/selectors → models. Domain
  logic lives in services, not in views; see
  `docs/development/architecture.md`.
- **A state transition has one method on the model** (or one service function
  when it needs a row lock) with one `update_fields` list, and the callers keep
  the orchestration: the notification, the recount, the audit. Hand-written
  copies drift: four lesson cancellations set the same fields, and only one of
  them wrote `hours_forfeited`.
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
- How to run the lanes (the full PostgreSQL lane in the background, the narrow
  area as one container, the blast-radius analysis) is `drively-test-and-verify`;
  why `pytest.ini` runs `-n 6 --dist worksteal` is in `docs/development/testing.md`.
  Ruff and black separately: `podman compose run --rm --no-deps backend sh -c "ruff check
  <files> && black --check <files>"`.
- **The formatter is black, never `ruff format`**: the two disagree on part of the
  tree (ruff folds a `.select_related(...)` chain black keeps open), and the gate
  is `black --check`, run by **`pnpm nx check backend`** through the
  `backend:format:check` target. `ruff check --fix` for imports and lint is
  fine. Never `pnpm nx format:check backend`: it resolves to Nx's own prettier,
  which always fails here and is not the backend gate.
- A parametrized test never puts a random value (`uuid4()`) into its test id:
  each xdist worker collects different ids and the run fails with "Different
  tests were collected". Use fixed `UUID("00000000-...-0001")` or explicit
  `ids=[...]`, and run a new parametrized test once without `-n 0`.
- Data shared by a backend test and a mobile test (parity vectors) lives under
  `apps/backend/tests/`, because the backend container sees only `apps/backend`;
  the Jest side reads it through `__dirname`.
- A text or number field declared by hand on a serializer that parses a request
  takes its column's limit, which ModelSerializer copies only for fields it
  builds: `max_length`, or a `max_value` from `apps/common/column_ceilings.py`.
  Without it a long value or a large number is a PostgreSQL error and a 500.
  `tests/test_serializer_text_limits.py` and `tests/test_serializer_number_limits.py`
  enforce it; the second lists the numbers that never reach a column, with why.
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
- Configuration comes from environment variables and `apps/backend/.env`
  (django-environ); its shape is `apps/backend/.env.example`.
- The dev server listens on 8000 inside the container, Postgres on 5432. **The
  dev container does not pick up code changes through auto-reload in this
  environment**: after changing the backend, and before browser QA, run `podman
  compose restart backend` (the database is a separate container, so the seed
  survives). Skip it and a response without the new fields will fail Zod on web
  and show a misleading error state.
- **The backend listens on `http://127.0.0.1:8000`**: that is how the committed
  `docker-compose.yml` publishes it, and that is the port the QA scripts use.
