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


## Demo data

`seed_demo_data` keeps AUTOWERA's real seeded fleet but adjusts local operational states for manual testing. The main category B manual car and the automatic car remain `ACTIVE`, the B+E set is marked `SERVICE`, and one motorcycle is marked `RETIRED`. Active vehicles remain available for lesson planning, while service and retired vehicles are present for filters, badges and unavailable-vehicle states. These local operational states do not change public school ratings, reviews or WORD pass-rate data.
