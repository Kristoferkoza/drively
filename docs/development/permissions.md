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
- `hasAnyPermission()` and `hasAllPermissions()` - direct checks.
- `hasPermissionGroup()` - domain checks.
- `canAccessSchoolSection()` - section-level access.

## Resolved authorization (ABAC-01)

The session membership endpoints (`/api/v1/schools/memberships/` and
`/{uuid}/`) additionally emit the backend-resolved authorization for the current
user's own memberships:

- `roleLabel` - the Polish role label (`Pełny dostęp` / `Manager` / `Biuro` /
  `Instruktor` / `Dostęp niestandardowy`), resolved by
  `permissions.py::resolve_role_label`.
- `roleAttributes` - `{ isOwner, isManager, isOffice, isInstructor }`.
- `capabilities` - `{ modules: { name: { view, manage } }, actions: { name } }`.

The UI renders `roleLabel` verbatim; it is **not** re-derived on the client (the
`getMembershipAccessLabel` heuristic was removed in the ABAC-01 contract slice).
The backend stays authoritative for the label, so the parity guarantee lives in
`tests/schools/test_membership_authorization_serializer.py`.

These fields are emitted only on the **session** endpoints, not on the staff
roster (`.../staff/`). Roster and the permission editor still read the raw
`permissions` dict; migrating that gating onto `capabilities` is `ABAC-02`.

## Access helper pattern

School panel pages should use:

```ts
const access = await getSchoolAccessOrNotFound(uuid, {
    requireAny: ['canViewStudents', 'canManageStudents'],
});
```

or a section/group based option when available.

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
