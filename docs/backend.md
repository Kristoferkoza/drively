# Backend

The backend is a Django application using Django REST Framework. School-related APIs are grouped in `apps/schools`.

## School API structure

```text
apps/schools/api/
apps/schools/serializers/
apps/schools/selectors/
apps/schools/services/
apps/schools/permissions.py
```

### API modules

API modules should contain view classes and request/response orchestration only. They can call selectors and services, but they should not contain long business operations.

Examples:

- `api/students.py`
- `api/vehicles.py`
- `api/availability.py`
- `api/finances.py`
- `api/documents.py`
- `api/exams.py`

### Selectors

Selectors are responsible for retrieving data and applying filters. They should avoid side effects.

Good selector responsibilities:

- list school students with query filters,
- list course exams by category/status/date,
- list vehicle fleet rows,
- list finance enrollment rows,
- fetch availability slots for a school or instructor.

### Services

Services are responsible for state changes and cross-model synchronization.

Good service responsibilities:

- schedule or update a lesson,
- update vehicle status,
- replace availability slots,
- synchronize readiness after document or exam changes,
- build finance CSV output,
- create in-app notifications.

### Serializers

Serializers should validate external input and expose stable API DTOs. Use explicit camelCase fields in API payloads and map them to snake_case model fields using `source` or explicit `save()` logic.

Avoid passing camelCase fields directly into Django models. A previous example was `licenseCategory`, which must be converted to `license_category` before saving a `SchoolVehicle`.

## Permissions

School work panel permissions are centralized in `apps/schools/permissions.py`. Use helper functions instead of reading `membership.permissions` directly in new code.

Preferred helpers:

```py
has_school_permission(membership, "canManageExams")
require_school_permission(membership, "canViewStudents")
require_any_school_permission(membership, ["canViewStudents", "canManageStudents"])
```

## Demo seed

The `seed_demo_data` command is owned by `apps.common` and implemented with domain builders in `apps/common/demo_seed/`. The command should remain idempotent.
