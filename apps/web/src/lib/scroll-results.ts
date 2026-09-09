// Both shells scroll an inner region rather than the document, so nothing the
// browser does about scroll position reaches it: paging from the bottom of one
// page landed on the bottom of the next. The scroller is found, not named.
export const scrollResultsToTop = () => {
    // The filter setters this hangs off are plain functions, so they are also
    // called from the unit tests, which run under node:test with no DOM.
    if (typeof document === 'undefined') return;

    findResultsScroller(document.getElementById('main-content'))?.scrollTo({
        top: 0,
    });
};

/** Falls back to the document's scrolling element, which a page without an inner one uses. */
const findResultsScroller = (main: HTMLElement | null): Element | null => {
    for (let node = main; node; node = node.parentElement) {
        const { overflowY } = getComputedStyle(node);
        const scrolls = overflowY === 'auto' || overflowY === 'scroll';
        if (scrolls && node.scrollHeight > node.clientHeight) return node;
    }
    return document.scrollingElement;
};
