# School vehicles

The vehicles module manages a school's fleet and links vehicles with lessons.

## Model

Vehicles are represented by `SchoolVehicle`.

Important fields:

- brand,
- model,
- year,
- registration number,
- license category,
- transmission,
- status,
- inspection validity date,
- insurance validity date,
- service notes.

## Statuses

- `ACTIVE` — vehicle can be used for lesson planning.
- `SERVICE` — vehicle is temporarily unavailable.
- `RETIRED` — vehicle has been withdrawn from active use.

Only active vehicles should be available for new lesson scheduling.

## Lesson relation

A `DrivingLesson` can reference a vehicle. Planning should prevent vehicle conflicts and should reject inactive vehicles.

## API ownership

- `api/vehicles.py` — HTTP endpoints,
- `selectors/vehicles.py` — fleet querysets and filters,
- `services/vehicles.py` — vehicle state changes.

## Permissions

- `canViewVehicles` — view fleet data.
- `canManageVehicles` — create, edit, or deactivate vehicles.
