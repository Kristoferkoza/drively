# School finances

The school finances area is available from `/szkoly/{schoolUuid}/finanse` for staff members with finance access. It uses the shared school area pattern: a `DashboardHeader`, route-backed `TabNav`, and tab visibility derived from the centralized school area navigation configuration.

## Tabs

- `Przegląd` (`/szkoly/{schoolUuid}/finanse`) shows revenue summaries, the monthly revenue chart, category totals, and a compact settlement card.
- `Płatności` (`/szkoly/{schoolUuid}/finanse/platnosci`) contains payment filters, the payment table, pagination, and CSV export for the currently selected filters.
- `Rozliczenia` (`/szkoly/{schoolUuid}/finanse/rozliczenia`) shows the marketplace settlement model, provider payouts, and settlement transactions. This route replaces the old standalone settlement screen from the navigation layer.
- `Oferta` (`/szkoly/{schoolUuid}/finanse/oferta`) links to course pricing, school services, and service orders. It is shown only when the employee can view pricing in addition to finances.

## Access rules

The financial overview, payment list, and settlement tabs require the `financeView` permission group. The offer tab additionally requires pricing access. The route guards use the same tab definitions that power the `TabNav`, so users do not see tabs they cannot open directly.

## Routing notes

The old standalone settlement page has been removed to avoid maintaining two competing finance entry points. Use the `Rozliczenia` tab inside `/szkoly/{schoolUuid}/finanse`.
