# Drively backend guidance

Django 5.2 + Django REST Framework API under `/api/v1/`. Podman Compose is the canonical local runtime.

## Commands

Nx targets for every app are listed once in `README.md`; this file adds only
what is specific to `apps/backend`.

The gates, the formatter trap and the worktree wrapper are in
`.claude/rules/backend-django.md`; `check` uses the fast SQLite lane and skips
the PostgreSQL concurrency test, and when the full PostgreSQL lane is required
is `drively-test-and-verify`.

Where migrations, `seed_demo_data` and the question catalog import may run is
`.claude/rules/security.md`. Starting and building the local stack
(`podman compose up`, `build`, `dev-env.mjs start`) needs no approval; any other
data import (a dump, a file from outside the repository) does.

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
