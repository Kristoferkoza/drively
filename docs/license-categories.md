# License categories

The category selection flow uses backend-backed license category data through `licensingApiPaths.categories`.

## Category selection page

The page `/wyszukiwarka/wybierz-kategorie` shows one card per license category.

A category is selectable when `eligibility.canStartCourse` is `true`. Selectable cards do not show a separate eligibility badge because the enabled card state is enough to communicate that the user can continue to the school search.

Disabled cards keep the minimum age badge, but they no longer display status labels such as `od 01.01.2030`. Instead, the card stays focusable with `aria-disabled` and exposes a tooltip with the reason why the category cannot be selected. The tooltip reason is derived from the backend eligibility payload:

- missing birth date asks the user to complete profile data,
- missing prerequisite license explains which previous category is required,
- future eligibility date explains when the user can start the course,
- unknown blockers fall back to a generic legal/formal requirements message.

## Runtime data source

Runtime screens should use `getLicenseCategories()` from `src/lib/category/api.ts`. The frontend does not keep a local license-category fixture; isolated previews should provide explicit test data next to the preview/test instead of reintroducing shared runtime mocks.
