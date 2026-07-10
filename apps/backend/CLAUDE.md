# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Django 5.2 + Django REST Framework backend for a driving school SaaS platform. Exposes a REST API under `/api/v1/`. Product features are documented in `docs/features/` and developer guides (architecture, api, testing, permissions) in `docs/development/`; `docs/README.md` is the index.

## Commands

All commands run inside Podman containers (`docker compose` works the same way if you use Docker). Nx wrappers are available from the workspace root: `nx test backend`, `nx lint backend`, `nx run backend:format:check`, `nx check backend`, `nx serve backend`, `nx migrate backend`.

```bash
# Start
podman compose up --build

# Migrations
podman compose exec backend python manage.py migrate

# Tests (need the db service; compose run starts it automatically)
podman compose run --rm backend pytest
podman compose run --rm backend pytest tests/schools/test_exams.py   # single file
podman compose run --rm backend pytest tests/schools                  # single domain

# Linting & formatting (no db needed)
podman compose run --rm --no-deps backend ruff check .
podman compose run --rm --no-deps backend ruff check . --fix   # apply autofixes + sort imports
podman compose run --rm --no-deps backend black --check .

# Data setup (requires running containers: podman compose up)
podman compose exec backend python manage.py seed_demo_data
podman compose exec backend python manage.py import_theory_questions /tmp/theory-catalog.xlsx
podman compose exec backend python manage.py createsuperuser
```

Config: `pyproject.toml` — 100-char line length, Ruff checks E4/E7/E9/F/I, Black shares the same length.

Tests run against the compose PostgreSQL service (`config.settings`, set via `pytest.ini`). `config.test_settings` is an optional SQLite override (`pytest --ds=config.test_settings`) for quick runs without the db service; note `tests/payments/test_refund_concurrency.py` requires PostgreSQL and fails on SQLite.

Two Nx test targets split fast/full: `nx run backend:test:fast` runs the SQLite lane (no db service, skips the concurrency test) and is what `nx check backend` depends on, for a fast inner loop; `nx test backend` runs the full PostgreSQL suite and must pass before merge.

API schema: `GET /api/schema/` · Swagger: `GET /api/docs/` · Admin: `http://localhost:8000/admin/`

## Architecture

### Apps

| App | Responsibility |
|-----|----------------|
| `apps/schools` | Core domain: courses, lessons, staff, availability, vehicles, exams, reviews, announcements |
| `apps/users` | Auth, profiles, JWT, Google/Facebook OAuth, notifications |
| `apps/payments` | Product/price catalog, checkout sessions, entitlements, subscriptions, seller accounts |
| `apps/theory` | Theory questions, license categories, exam and practice sessions |
| `apps/licensing` | License category reference data |
| `apps/driver_zone` | Premium "Driver Zone" content (gated by payments) |
| `apps/common` | Shared utilities, `seed_demo_data` builders |

### Layering rules

```
API view  →  serializer  →  service / selector  →  model
                               ↑ presenter (shared formatting)
```

- **API modules** (`apps/schools/api/`): HTTP, auth, status codes, serializer orchestration only — no business logic.
- **Selectors** (`apps/schools/selectors/`): read-only querysets and filters; may use presenters. No side effects.
- **Services** (`apps/schools/services/`): state mutations, cross-model sync, notifications; may use presenters.
- **Presenters** (`apps/schools/presenters/`): shared payload-formatting helpers. Below serializers in dependency order — selectors and services import presenters, never serializers.
- **Serializers** (`apps/schools/serializers/`): request validation and response shaping only.
- **Models** (`apps/schools/models/`): persistence and low-level domain constraints.

### Import rules for `apps/schools`

- **Models:** import from `apps.schools.models` everywhere (serializers, selectors, services, tests). Treat concrete files inside `apps/schools/models/` as package internals.
- **Serializers:** import from concrete modules (e.g. `apps/schools/serializers/lessons.py`). Do not use `apps.schools.serializers` as a barrel.
- **Selectors/services/presenters:** import from their concrete domain modules.
- **URL modules** (`apps/schools/urls/`): import view classes directly from `apps/schools/api/<domain>.py`.
- **Membership checks:** keep in `apps/schools/api/memberships.py` (HTTP-facing auth helpers).
- **Dashboard aggregation:** `apps/schools/selectors/dashboard/payload.py` composes smaller selectors; keep it there.

### Payment work

New payment provider integrations and checkout/entitlement logic belong in `apps/payments`. Do not grow course-enrollment serializers or Driver Zone serializers to hold payment behavior.

## Testing conventions

- Test helpers live in `tests/helpers/` — use them for user creation, authenticated clients, school fixtures, availability setup.
- Mirror the app domain structure: `tests/schools/`, `tests/payments/`, `tests/users/`, `tests/theory/`.
- Large workflows use nested packages: `tests/schools/lessons/`, `tests/schools/search/`.
- Tests focus on API contracts and user-visible behavior, not implementation details.
- Do not update a test to match a regression — fix the application code.
- Add tests for new permissions and new cross-model synchronization rules.

## Migration hygiene

Keep migrations deterministic and schema-focused. Do not add generator or provenance comments to migration files; document context in the relevant `docs/features/` doc instead.

## Django admin

School admin is split by domain under `apps/schools/admin/`. Add new registrations to the matching domain module, not a single flat file. `apps/schools/admin/__init__.py` handles autodiscovery imports.
