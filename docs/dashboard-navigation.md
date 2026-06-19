# Dashboard navigation

The dashboard layout fetches `DashboardNavState` on the server through `dashboardApiPaths.nav` and passes it to `DashboardNavStateProvider`.

Sidebar and mobile bottom navigation read the current state from the provider instead of receiving it through props. This keeps navigation rendering in one shared client-side source of truth.

## Learning section preference

The profile preferences page exposes the `showLearningSection` option. Navigation uses the inverse field from `DashboardNavState`:

- `showLearningSection: true` means `hideLearningSection: false`.
- `showLearningSection: false` means `hideLearningSection: true`.

When the user toggles this preference, the preferences tab updates the provider optimistically before the API request finishes. This makes the sidebar and mobile bottom navigation react immediately, without waiting for a full page refresh.

After the save succeeds, the tab calls `router.refresh()` so the server-rendered dashboard state can be synchronized with the backend response. If the save fails, the tab rolls back both local preferences and the optimistic navigation state.
For the profile-side implementation details, see [Profile preferences](profile-preferences.md).

## Strefa kierowcy

The dashboard navigation includes one user-facing entry named `Strefa kierowcy` that points to `/strefa-kierowcy`. Keep it as one sidebar item while the module groups educational materials, legal updates and job offers under a single hub. The hub should show cards that link to `/strefa-kierowcy/materialy`, `/strefa-kierowcy/aktualnosci` and `/strefa-kierowcy/praca`. Do not split those areas into separate sidebar items until one of them becomes a standalone product surface.


## School dashboard areas

The school dashboard at `/szkoly/[uuid]` is a compact area map. The `Szkoła` card opens `/szkoly/[uuid]/szkola`, where profile, announcements, instructor self-availability and school settings are grouped under one route-backed tab area. Avoid reintroducing standalone root routes for announcement, availability or settings work; keep those flows inside `/szkoly/[uuid]/szkola/*` so the school profile context stays consistent.

The `Kursanci` card opens `/szkoly/[uuid]/kursanci`. Student lists, the waiting-instructor queue, documents and exams are all tabs inside this area: `/kursanci`, `/kursanci/oczekujacy`, `/kursanci/dokumenty` and `/kursanci/egzaminy`. Avoid reintroducing standalone school root routes for documents or exams; these flows are part of the student/course lifecycle.

## School pricing subpages

The main school cennik page remains `/szkoly/[uuid]/cennik` and manages course offers used by the current course checkout. The broader service catalog is available at `/szkoly/[uuid]/uslugi` and is linked from the cennik header instead of adding another top-level sidebar entry. Both pages use the pricing permission groups.

## Learner course area and standalone hours

The `Moje kursy` navigation item is visible whenever the learning section is enabled, not only when the user already has an enrollment. This keeps the learner area reachable for users who bought standalone driving-hour packages without enrolling in a full course.

Standalone service orders live under `/moje-kursy/uslugi`, while driving-hour balances live under `/moje-kursy/jazdy-doszkalajace`. The main `/moje-kursy` header links to both pages, and the existing course detail routes remain under `/moje-kursy/[uuid]`.

The service order management page lives at `/szkoly/[uuid]/zamowienia-uslug`. It is linked from the school finances page and the service catalog header when the user can view finances. Viewing requires the finance view permission group, while fulfillment updates require `canManageFinances`.
