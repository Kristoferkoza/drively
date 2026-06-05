# School panel patterns

The school panel uses repeated list pages for students, finances, documents, reviews, staff, exams and lessons. These pages should keep their filters visually consistent and avoid duplicating URL-state wiring.

## Entity filters

Interactive list filters should use the shared filter primitives from `src/components/entity/filters`:

- `EntitySearchFilters` renders the common layout: search input, inline primary filters and optional `FiltersSheet` button with the active filters count.
- `FilterSheetField` wraps non-select controls, such as `DatePicker`, inside the filters sheet with a consistent label.
- `createFilterValueSetter`, `createNullableFilterSetter`, `setDateRangeFilter` and `setFiltersWithPageReset` update paginated `useQueryStates` filters and reset `page` to `0` in one place.
- `useUrlStringFilter` creates a single string `nuqs` filter with `shallow: false`; keep it for simple non-paginated filters.

Keep the most frequently changed filters inline, for example search, category and sorting. Put secondary filters, such as statuses, date ranges and detailed flags, inside the sheet. The active count should include only filters hidden in the sheet.

## URL state

List filters should keep their state in URL search params. Search inputs should use debounced updates. Filters that affect paginated lists must reset the page through the shared helpers from `src/components/entity/filters`; do not hand-write `{ page: 0 }` in every filter callback.

Avoid creating route-specific copies of the same search + sheet markup. Route filter components should primarily define query keys, option lists and clear/reset behavior.
