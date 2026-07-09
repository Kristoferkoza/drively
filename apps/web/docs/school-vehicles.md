# School vehicles

The school vehicles area lives under `/szkoly/[uuid]/pojazdy` and is one of the main school dashboard areas. It uses the shared route-backed `TabNav` from the school area navigation configuration, so every tab has a stable URL and can be linked from other parts of the app.

## Routes

- `/szkoly/[uuid]/pojazdy` - fleet list with vehicle CRUD actions.
- `/szkoly/[uuid]/pojazdy/dostepnosc` - availability and usage overview based on vehicle status and lesson counters.
- `/szkoly/[uuid]/pojazdy/serwis` - inspection, insurance and service notes overview.

## Access rules

The whole area requires the `vehicleView` permission group. The add, edit and deactivate actions are visible only for users with `canManageVehicles`.

The visible tabs are defined in `src/app/(dashboard)/szkoly/[uuid]/_shared/lib/schoolAreaNavigation.ts`. Use this shared configuration instead of hard-coding vehicle tabs in page components.

## Fleet

The fleet tab renders the full vehicle list in a `StaticTable`. It shows vehicle identity, license category, status, inspection and insurance dates, lesson counters and management actions when allowed.

## Availability

The availability tab groups vehicles into active, service and retired counters. It also shows active and service vehicles with scheduled and completed lesson counters. This view is intentionally lightweight until a full calendar-based vehicle reservation view is added.

## Service

The service tab highlights inspection and insurance dates. Missing, overdue and soon-expiring dates are shown with badges, and vehicles in service are sorted to the top. Service notes are displayed directly in the vehicle card.
