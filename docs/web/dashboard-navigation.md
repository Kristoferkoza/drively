# Dashboard navigation

The dashboard layout fetches `DashboardNavState` on the server through `dashboardApiPaths.nav` and passes it to `DashboardNavStateProvider`.

Sidebar and mobile bottom navigation read the current state from the provider instead of receiving it through props. This keeps navigation rendering in one shared client-side source of truth.

## Mobile bottom navigation

The mobile bottom navigation has five slots. Four slots are reserved for the highest-priority direct destinations, and the fifth slot is the `Więcej` action. `Więcej` opens a bottom drawer with every remaining mobile-available dashboard destination so phone users can reach the same core areas that are available from the desktop sidebar.

Primary mobile slots are chosen from the current `DashboardNavState`: `Strona główna`, `Praca` for users connected to a school or `Moje kursy` for learner-only users, `Mój kalendarz`, and `Powiadomienia`. If one of those preferred items is not visible, the next visible mobile tab fills the direct slot.

The overflow drawer includes visible destinations that do not fit in the direct bar, including `Wyszukiwarka` and `Profil`. The `Więcej` trigger is marked active when the current route belongs to an overflow item, and clicking any drawer item closes the drawer before navigation continues.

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

The school dashboard at `/szkoly/[uuid]` is a compact area map. The `Szkoła` card opens the first accessible top-level school tab, usually `/szkoly/[uuid]/szkola/dane`. School profile data, working hours, organization, preferences, announcements, instructor schedule and leave are grouped under one route-backed tab area. Avoid reintroducing standalone root routes or nested settings tabs for this work; keep those flows inside top-level `/szkoly/[uuid]/szkola/*` tabs so the school profile context stays consistent.

The `Kursanci` card opens `/szkoly/[uuid]/kursanci`. Student lists, the waiting-instructor queue, documents and exams are all tabs inside this area: `/kursanci`, `/kursanci/oczekujacy`, `/kursanci/dokumenty` and `/kursanci/egzaminy`. Avoid reintroducing standalone school root routes for documents or exams; these flows are part of the student/course lifecycle.

The `Lekcje` card opens `/szkoly/[uuid]/lekcje`, which is a real overview tab with lesson counters and shortcuts. Operational lesson views stay under route-backed tabs: `/lekcje/nadchodzace`, `/lekcje/kalendarz`, `/lekcje/rozliczenia` and `/lekcje/przeszle`. Do not add separate today/tomorrow tabs; those scopes are filters in upcoming lessons and summaries in the overview. Do not replace the root page with a redirect; the card should open the lesson area context first.

The reusable visual calendar lives in `src/components/schedule-calendar`. It contains the generic day/week renderer, timeline math, event styling, legend rendering, shared date helpers, visual event roles and typed extension points for feature-specific actions. The implementation uses English JSDoc because the component is expected to become a cross-product primitive and should be understandable without reading any school-domain code first. School and lesson pages now pass normalized calendar events into this global component instead of keeping timeline rendering inside the school feature folder.

## School offer subpages

The school offer area lives under `/szkoly/[uuid]/finanse/oferta`. Its second-level tabs are `/finanse/oferta/cennik` for course offers, `/finanse/oferta/uslugi` for the service catalog and `/finanse/oferta/zamowienia` for purchased service orders. Do not reintroduce standalone root routes for cennik, services or service orders; they belong to the finance offer context.

The `Finanse` dashboard card is visible for staff with finance access or pricing/offer access. Staff with finance access open `/szkoly/[uuid]/finanse`, while staff with pricing access only open `/szkoly/[uuid]/finanse/oferta` so they do not land on a forbidden finance overview.

## Learner course area and standalone hours

The `Moje kursy` navigation item is visible whenever the learning section is enabled, not only when the user already has an enrollment. This keeps the learner area reachable for users who bought standalone driving-hour packages without enrolling in a full course.

Standalone service orders live under `/moje-kursy/uslugi`, while driving-hour balances live under `/moje-kursy/jazdy-doszkalajace`. The main `/moje-kursy` header links to both pages, and the existing course detail routes remain under `/moje-kursy/[uuid]`.

The service order management tab lives at `/szkoly/[uuid]/finanse/oferta/zamowienia`. Viewing requires the finance view permission group, while fulfillment updates require `canManageFinances`.
