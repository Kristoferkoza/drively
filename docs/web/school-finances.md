# School finances

The school finances area is available from `/szkoly/{schoolUuid}/finanse` for staff members with finance or offer access. It uses the shared school area pattern: a `DashboardHeader`, route-backed `TabNav`, and tab visibility derived from the centralized school area navigation configuration.

## Tabs

- `Przegląd` (`/szkoly/{schoolUuid}/finanse`) shows revenue summaries, the monthly revenue chart, category totals, and a compact settlement card.
- `Płatności` (`/szkoly/{schoolUuid}/finanse/platnosci`) contains payment filters, the payment table, pagination, and CSV export for the currently selected filters.
- `Rozliczenia` (`/szkoly/{schoolUuid}/finanse/rozliczenia`) shows the marketplace settlement model, provider payouts, and settlement transactions. This route replaces the old standalone settlement screen from the navigation layer.
- `Oferta` (`/szkoly/{schoolUuid}/finanse/oferta`) groups a second-level tab area for course pricing, school services, and service orders: `/finanse/oferta/cennik`, `/finanse/oferta/uslugi` and `/finanse/oferta/zamowienia`. It is shown for employees with finance access or pricing access, while nested tabs still respect their own permission groups.

## Access rules

The financial overview, payment list, settlement tab, and service-order tab require the `financeView` permission group. Course pricing and service catalog tabs require `pricingView`. Staff with pricing access but no finance access can still enter the area from the dashboard; the card points them directly to `/finanse/oferta` instead of the finance overview. The route guards use the same tab definitions that power the `TabNav`, so users do not see tabs they cannot open directly.

## Routing notes

The old standalone settlement, cennik, service catalog and service-order pages have been removed to avoid maintaining competing finance and offer entry points. Use the route-backed tabs inside `/szkoly/{schoolUuid}/finanse`. Finance overview-only UI, including `FinancesChart`, and the monthly income schema live directly under `src/app/(dashboard)/szkoly/[uuid]/finanse` instead of a legacy `(finances)` route group.
