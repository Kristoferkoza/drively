# School work permissions

School panel access is controlled by the `permissions` JSON field on `SchoolStaffMembership`. Permissions are centralized on the backend and mirrored on the frontend.

## Backend source of truth

Backend definitions live in:

```text
apps/schools/permissions.py
```

This file owns:

- all known permission keys,
- default permission presets,
- instructor and manager presets,
- permission groups,
- helper functions for access checks.

Use helpers instead of reading `membership.permissions` directly.

```py
has_school_permission(membership, "canViewVehicles")
has_any_school_permission(membership, ["canViewVehicles", "canManageVehicles"])
require_school_permission(membership, "canManageVehicles")
require_any_school_permission(membership, ["canViewVehicles", "canManageVehicles"])
```

## Frontend helpers

Frontend permission helpers live in:

```text
src/lib/work-permissions/
```

Important concepts:

- `WorkPermissions` - the full frontend permission shape.
- `EMPTY_WORK_PERMISSIONS` - safe default with all permissions disabled.
- `INSTRUCTOR_WORK_PERMISSIONS` - instructor preset.
- `MANAGER_WORK_PERMISSIONS` - manager preset.
- `hasAnyPermission()` and `hasAllPermissions()` - direct checks on single keys.
- `hasCapability()` / `hasAnyCapability()` - module and action checks against the
  capability set the backend resolved.
- `SchoolPolicy` / `toSchoolPolicy()` - the `{ permissions, capabilities }` pair
  every gating helper takes.

## Resolved authorization (ABAC-01)

The session membership endpoints (`/api/v1/schools/memberships/` and
`/{uuid}/`) additionally emit the backend-resolved authorization for the current
user's own memberships:

- `roleLabel` - the Polish role label (`Pełny dostęp` / `Manager` / `Biuro` /
  `Instruktor` / `Dostęp niestandardowy`), resolved by
  `permissions.py::resolve_role_label`.
- `roleAttributes` - `{ isOwner, isManager, isOffice, isInstructor }`.
- `capabilities` - `{ modules: { name: { view, manage } }, actions: { name } }`.
- `modules` - the panel modules this membership reaches, in panel order
  (`SHELL-01`, see below).

The UI renders `roleLabel` verbatim; it is **not** re-derived on the client (the
`getMembershipAccessLabel` heuristic was removed in the ABAC-01 contract slice).
The backend stays authoritative for the label, so the parity guarantee lives in
`tests/schools/test_membership_authorization_serializer.py`.

These fields are emitted only on the **session** endpoints, not on the staff
roster (`.../staff/`). The roster and the permission editor still read the raw
`permissions` dict — there the keys *are* the subject of the screen.

## Shared policy engine (ABAC-04)

Which permission keys a module or action requires is decided in exactly one
place: `apps/backend/apps/schools/capabilities.py`. The backend resolves it per
membership and emits the answer as `capabilities`; web and mobile only name the
capability they need:

```ts
hasCapability(capabilities, 'students:view');
hasCapability(capabilities, 'action:export_lesson_documentation');
```

The naming is the backend's: `"<module>:view"`, `"<module>:manage"` and
`"action:<name>"`, matching `capabilities.py::_capability_keys`. An unknown or
no-longer-emitted capability reads as **denied**, never granted.

Clients keep reading single `canX` keys directly — those are layer-1 primitives
the backend emits verbatim, and they carry no hidden grouping.

## Module registry (SHELL-01)

`apps/backend/apps/schools/modules.py` is the panel's module list. It decides
which modules exist, in what order, what each is called, who reaches it, and
which platforms it belongs on. The session endpoints emit only the modules the
membership reaches:

```json
{ "key": "lessons", "label": "Lekcje", "description": "…",
  "icon": "CalendarDays", "platforms": ["web", "mobile"] }
```

Each client adds presentation only: the icon component for the shared lucide
identifier (`lucide-react` / `lucide-react-native`) and the route (web tab
hrefs, mobile route slugs). A module the payload carries but a client has no
presentation for is skipped, never drawn broken.

Adding a module to the panel is one entry in `modules.py` plus one route entry
per platform. Deliberate platform differences belong in the registry's
`platforms` field — today only the operations hub is web-only.

## Parity gate (SHELL-02)

```bash
node scripts/claude/validate-policy-parity.mjs
```

Nothing in a type-check, a pytest run or a Jest run sees both sides of the
contract, so the drift that survives all three is exactly the dangerous kind: a
renamed capability reads as denied (a feature quietly disappears) and a module
without a presentation entry is quietly skipped. This validator reads all three
trees and fails on:

- a capability name a client references that the backend does not emit, or the
  other way round;
- a module the registry places on a platform that has no presentation there, or
  a presentation for a module the registry dropped;
- two platforms drawing one module with different icons.

It runs in `preflight.mjs` and in the `automation` gate of
`required-checks.mjs`.

## Access helper pattern

School panel pages should use:

```ts
const access = await getSchoolAccessOrNotFound(uuid, {
    requireCapabilitiesAny: ['students:view'],
});
```

`requireAny` remains for gates that genuinely hang on one raw permission key.

## Permission naming

Use `canViewX` for read access and `canManageX` for write access.

Examples:

- `canViewStudents`, `canManageStudents`
- `canViewVehicles`, `canManageVehicles`
- `canViewDocuments`, `canManageDocuments`
- `canViewExams`, `canManageExams`
- `canViewFinances`

Finance management is intentionally narrower at this stage because the module starts as a payments overview and CSV export.

## Adding a new permission

When adding a new permission:

1. Add it to backend `apps/schools/permissions.py`.
2. Add it to frontend `WorkPermissions` schema and presets.
3. Add it to relevant frontend permission groups.
4. Update mock data and test fixtures.
5. Use helper functions in new backend and frontend code.
6. Update this document.
