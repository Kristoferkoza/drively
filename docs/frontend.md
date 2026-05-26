# Frontend

The frontend is a Next.js App Router application. Most school work panel screens live under:

```text
src/app/(dashboard)/szkoly/[uuid]/
```

## School module file convention

For school panel modules, prefer this structure:

```text
module/
  components/
  lib/
    api.ts
    actions.ts
    schemas.ts
    types.ts
    constants.ts
    searchParams.ts
```

Use files only when they are needed:

- `api.ts` — backend requests and response parsing.
- `actions.ts` — server actions, redirects, cache invalidation.
- `schemas.ts` — Zod schemas for API DTOs and form validation.
- `types.ts` — local TypeScript types that are not directly inferred from schemas.
- `constants.ts` — stable UI constants, options, and compatibility re-exports.
- `searchParams.ts` — parsing and normalizing page query params.

## Access checks

Use the school access helper instead of repeating manual permission logic in pages.

Example:

```ts
const access = await getSchoolAccessOrNotFound(uuid, {
    requireAny: ['canViewStudents', 'canManageStudents'],
});
```

When possible, prefer permission groups or section-level access checks over ad hoc boolean expressions.

## Status presentation

Status labels and badge variants should come from `src/lib/status/*`. Helpers should use explicit `switch` statements, not dynamic object indexing, to avoid `security/detect-object-injection` warnings.

Examples:

```ts
getExamStatusLabel(status)
getExamStatusVariant(status)
getVehicleStatusLabel(status)
getVehicleStatusVariant(status)
```

## Shared list UI

Small shared list components live in `src/components/entity/`. Prefer reusing these for filters, empty states, summary cards, table wrappers, and loading opacity before creating large abstractions.
