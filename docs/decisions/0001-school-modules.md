# ADR 0001: Split school modules by domain

## Status

Accepted

## Context

The school module grew from a small set of endpoints into a broad operational panel covering staff, students, lessons, vehicles, availability, finances, documents, exams, pricing, announcements, and public search.

Keeping all views and serializers in single files made changes slower and increased the risk of regressions. It also made it hard to distinguish HTTP handling, query logic, state changes, and response formatting.

## Decision

Split the school backend by domain and layer:

```text
apps/schools/api/
apps/schools/models/
apps/schools/serializers/
apps/schools/selectors/
apps/schools/services/
apps/schools/permissions.py
```

Rules:

- API modules handle HTTP and call serializers/services/selectors.
- Selectors own querysets and filtering.
- Services own mutations and cross-model synchronization.
- Serializers own validation and DTO shape.
- Models are grouped by domain and re-exported from `apps.schools.models`.
- Permissions are centralized in one backend module and mirrored on the frontend.

Frontend school modules follow a consistent route-local structure:

```text
module/
  components/
  lib/
    api.ts
    actions.ts
    schemas.ts
    types.ts
```

Shared frontend concepts are centralized in:

- `src/lib/work-permissions`,
- `src/lib/status`,
- `src/components/entity`.

## Consequences

Benefits:

- smaller files,
- easier domain-specific test runs,
- clearer ownership of logic,
- fewer duplicated permission and status helpers,
- easier onboarding for future features.

Trade-offs:

- more files and imports,
- refactors must avoid circular imports,
- package-level model re-exports must stay stable after large moves.

## Follow-up work

- Continue moving business logic from API modules to services.
- Keep selectors side-effect free.
- Avoid star imports in new modules.
- Import school models from `apps.schools.models`, not from concrete files inside `apps/schools/models/`.
- Keep documentation updated when a module changes behavior.
