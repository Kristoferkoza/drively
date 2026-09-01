/**
 * Put the reader back at the top of a result list they just changed.
 *
 * Both shells scroll an inner region rather than the document, so nothing the
 * browser does about scroll position on navigation reaches it. Paging from the
 * bottom of one page landed on the bottom of the next, looking at the footer
 * instead of the first row of the results just asked for; narrowing a filter
 * did the same. Reported on 2026-08-31 for the driver zone material list, but
 * it is every paginated and every filtered list in the product.
 *
 * The jump is instant on purpose: a page change is not a scroll gesture, and
 * an animated scroll here would be motion carrying no meaning (DESIGN.md §5).
 */
export const scrollResultsToTop = () => {
    // The filter setters this hangs off are plain functions, so they are also
    // called from the unit tests, which run under node:test with no DOM.
    if (typeof document === 'undefined') return;

    document.getElementById('main-content')?.scrollTo({ top: 0 });
};
