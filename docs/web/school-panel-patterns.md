# School panel patterns

The school panel uses repeated list pages for students, finances, documents, reviews, staff, exams and lessons. These pages should keep their filters visually consistent and avoid duplicating URL-state wiring.

## Entity filters

Interactive list filters should use the shared filter primitives from `src/components/entity/filters`:

- `EntitySearchFilters` renders the common layout: search input, inline primary filters and optional `FiltersSheet` button with the active filters count.
- `FilterSheetField` wraps non-select controls, such as `DatePicker`, inside the filters sheet with a consistent label.
- `createFilterValueSetter`, `createNullableFilterSetter`, `setDateRangeFilter`, `setFiltersWithPageReset` and `createClearFiltersHandler` update paginated `useQueryStates` filters and reset `page` to `0` in one place.
- `useUrlStringFilter` creates a single string `nuqs` filter with `shallow: false`; keep it for simple non-paginated filters.

Keep the most frequently changed filters inline, for example search, category and sorting. Put secondary filters, such as statuses, date ranges and detailed flags, inside the sheet. The active count should include only filters hidden in the sheet. School-panel list filters should let inline controls stack on mobile and return to a horizontal layout from `sm`, usually by passing `inlineControlsClassName="flex-col items-stretch sm:flex-row sm:items-center"` to `EntitySearchFilters` and `w-full sm:w-*` widths to sorting/select controls.

## URL state

List filters should keep their state in URL search params. Search inputs should use debounced updates. Filters that affect paginated lists must reset the page through the shared helpers from `src/components/entity/filters`; do not hand-write `{ page: 0 }` in every filter callback. Simple sheet reset buttons should use `createClearFiltersHandler(setFilters, patch)` so route components only declare which secondary filters are cleared.

Avoid creating route-specific copies of the same search + sheet markup. Route filter components should primarily define query keys, option lists and clear/reset behavior.

## Pagination and dashboard excerpts

Full school-panel lists that can grow should use `createPaginationLoader()` in route-local `lib/searchParams.ts`, pass `limit`/`offset` to the backend fetcher and render the shared `Pagination` component next to the list content. This includes students, lessons, documents, reviews, staff, exams, finances and practical WORD exam attempts on the quality pass-rate tab.

Dashboard preview cards should exist only when they are rendered on an area overview, such as the school profile overview or the operations overview. The root school dashboard uses `SchoolAreaGrid` and should not keep one-off legacy preview cards for areas that now have their own route-backed tabs. Preview cards must live next to the real area that renders them, for example the school profile overview cards live under `src/app/(dashboard)/szkoly/[uuid]/szkola/components`, not in legacy route groups like `(announcement)` or `(school-info)`. Finance overview-only components and schemas should likewise live under `src/app/(dashboard)/szkoly/[uuid]/finanse`, not in a legacy `(finances)` route group used only as component storage. Preview cards must receive fully resolved `schoolRoutes.*.format(...)` hrefs; do not pass relative fragments such as `"dokumenty"` or `"cennik"` and do not re-add a generic section fallback to `DashboardCardWrapper`, because moved areas often live below nested routes.

Area roots should render useful overview pages when the dashboard card points to them. For example `/szkoly/[uuid]/lekcje` shows counters and shortcuts instead of redirecting immediately to `/lekcje/nadchodzace`, while detailed lists remain in route-backed tabs. Top-level school areas with multiple pages should keep the `DashboardHeader` and route-backed tabs in an area shell component, such as `StudentsAreaShell`, `VehiclesAreaShell`, `ReviewsAreaShell` or `StaffAreaShell`, instead of duplicating wrapper markup in every page. Area-specific tab wrappers should come from `src/app/(dashboard)/szkoly/[uuid]/_shared/components/SchoolAreaTabs.tsx`; do not add another local `TabNav` wrapper unless the area needs a second-level tab set, like `Finanse → Oferta` or `Szkoła → Ustawienia`.

## School area navigation config

School-panel area cards, route-backed tabs and permission checks share the navigation modules in `src/app/(dashboard)/szkoly/[uuid]/_shared/lib`:

- `schoolAreaNavigationTypes.ts` stores area and tab keys plus the shared tab definition type,
- `schoolAreaNavigationAccess.ts` stores permission predicates and default destination helpers,
- `schoolAreaNavigationDefinitions.ts` stores area cards and tab definitions,
- `schoolAreaNavigation.ts` keeps the public API used by pages and shell components.

Keep new school areas and tabs in these shared modules instead of defining local `TabNav` arrays inside pages. When adding a tab, update the definition and the related permission predicate together so direct route guards and visible tabs stay aligned.

## Finance and settlement copy

Finance and settlement views should use business-facing labels for schools. Prefer `wypłaty`, `koszt obsługi płatności`, `konto rozliczeniowe` and `środki szkoły` over implementation-oriented wording such as provider payouts or operator internals. Shared settlement status labels live in `src/app/(dashboard)/szkoly/[uuid]/finanse/lib/settlement-labels.ts` and are reused by both the finance overview and `/szkoly/[uuid]/finanse/rozliczenia`.

## School services catalog

The school services catalog lives at `/szkoly/[uuid]/finanse/oferta/uslugi` and uses the same pricing permission groups as the course-offer cennik. `pricingView` allows reading services, while `pricingManage` allows creating, editing and deactivating them.

Services are the only supported source of course add-ons. A service can be visible as a course add-on, standalone purchase, or both. The frontend keeps both price contexts in the form:

- `courseAddonPrice` and `courseAddonDiscountRules` for services selected during course checkout,
- `standalonePrice` and `standaloneDiscountRules` for services bought outside a course.

Do not add course-checkout logic to the service management page. The catalog page should only manage the offer data; later checkout and fulfillment patches should consume this API through dedicated purchase flows.

## School service orders

Standalone service purchases are operationally handled in `/szkoly/[uuid]/finanse/oferta/zamowienia`. Keep this tab separate from the service catalog: `/finanse/oferta/uslugi` defines what the school sells, while `/finanse/oferta/zamowienia` tracks who bought a service and whether it has been fulfilled. Filters should stay URL-based for list state, but fulfillment edits should go through server actions and revalidate the order page.
