# Drively backend guidance

Django 5.2 + Django REST Framework API under `/api/v1/`. Podman Compose is the canonical local runtime.

## Commands

Nx targets for every app are listed once in `README.md`; this file adds only
what is specific to `apps/backend`.

The `lint` and `format:check` targets are not part of that list on purpose:
`pnpm nx format:check backend` resolves to Nx's own formatter rather than this
project's black, and `check` already runs both tools in the container. See
`.claude/rules/backend-django.md`.

`check` uses the fast SQLite lane and skips the PostgreSQL concurrency test. The full PostgreSQL suite must pass before merging backend changes where database behavior matters.

Migrations and `seed_demo_data` may run against the local development database
without asking: both reset state, neither has a dry run, so confirm the target
first, and never point either at production or an unidentified database. Data
imports, container builds and persistent service startup still require explicit
interactive approval. Never read backend `.env` files.

Pytest is different: a test may call `seed_demo_data` internally against the
isolated test database. From an isolated worktree run such tests only through
`scripts/claude/backend-worktree-check.ps1 test-fast ...` on Windows or
`bash scripts/claude/backend-worktree-check.sh test-fast ...` on Unix. Running
tests this way does not authorize importing data.

## Layering

```text
API view -> serializer -> service/selector -> model
                         -> presenter for shared payload formatting
```

- API modules handle HTTP, auth, status and orchestration only.
- Selectors are read-only queries.
- Services own mutations, synchronization and notifications.
- Presenters format shared payloads below serializers.
- Serializers validate requests and shape responses.
- Import school models from `apps.schools.models`; import serializers/services/selectors/presenters from concrete domain modules.
- Payment and entitlement behavior belongs in `apps/payments`.

## Contracts and permissions

Invoke `drively-api-contract` for endpoint, serializer, status, filter or schema changes. Invoke `drively-school-permissions` whenever data is school-scoped.

- Server-side authorization is authoritative.
- Filter list querysets and protect detail/mutation routes against cross-school access.
- Add tests for unauthenticated, wrong-school, removed/inactive member and insufficient-role cases where relevant.
- Use deterministic schema-focused migrations; no generated provenance comments.
- Update web/mobile consumers and docs in the safe rollout order.

## Testing

Use helpers in `tests/helpers/`, mirror domain structure, and test user-visible API contracts rather than implementation details. Fix application regressions instead of weakening tests.
