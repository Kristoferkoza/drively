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
 * Which element scrolls differs between the shells, and that is what broke
 * the panel (QA-31): the public shell scrolls `#main-content` itself, the
 * panel scrolls its parent while `main` stays `overflow: visible`, so a
 * `scrollTo` on `main` there moved nothing and the reader stayed at the
 * bottom. The scroller is therefore found rather than named: the nearest
 * ancestor of `#main-content`, itself included, that actually scrolls.
 *
 * The jump is instant on purpose: a page change is not a scroll gesture, and
 * an animated scroll here would be motion carrying no meaning (DESIGN.md §5).
 */
export const scrollResultsToTop = () => {
    // The filter setters this hangs off are plain functions, so they are also
    // called from the unit tests, which run under node:test with no DOM.
    if (typeof document === 'undefined') return;

    findResultsScroller(document.getElementById('main-content'))?.scrollTo({
        top: 0,
    });
};

/**
 * The element whose scroll position holds the result list: the first element
 * from `main` upwards that is allowed to scroll vertically and has something
 * to scroll. Falls back to the document's scrolling element, which is what a
 * page without an inner scroll region uses.
 */
const findResultsScroller = (main: HTMLElement | null): Element | null => {
    for (let node = main; node; node = node.parentElement) {
        const { overflowY } = getComputedStyle(node);
        const scrolls = overflowY === 'auto' || overflowY === 'scroll';
        if (scrolls && node.scrollHeight > node.clientHeight) return node;
    }
    return document.scrollingElement;
};
