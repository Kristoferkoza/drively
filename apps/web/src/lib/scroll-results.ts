// Both shells scroll an inner region rather than the document, so nothing the
// browser does about scroll position on navigation reaches it: paging from the
// bottom of one page landed on the bottom of the next. Which element scrolls
// differs between the shells, so the scroller is found rather than named: the
// nearest ancestor of `#main-content`, itself included, that actually scrolls.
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
