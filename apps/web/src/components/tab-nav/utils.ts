/** Removes trailing slashes from a href string. */
const normalizeHref = (href: string): string => {
    if (!href) return '/';
    return href.length > 1 ? href.replace(/\/+$/, '') : href;
};

/** Joins two path segments safely (no double slashes). */
export const joinHrefs = (a: string, b: string): string => {
    const left = a.replace(/\/+$/, '');
    const right = b.replace(/^\/+/, '');
    return right ? `${left}/${right}` : left || '/';
};

/** Checks whether href is active, with support for subroutes. */
export const isHrefActive = (pathname: string, href: string): boolean => {
    const pathnameNormalized = normalizeHref(pathname);
    const hrefNormalized = normalizeHref(href);

    // Exact match
    if (pathnameNormalized === hrefNormalized) return true;

    // Subroute match
    return pathnameNormalized.startsWith(`${hrefNormalized}/`);
};

/** Checks whether href is active by exact normalized match only. */
export const isHrefExactActive = (pathname: string, href: string): boolean =>
    normalizeHref(pathname) === normalizeHref(href);

interface TabRailScrollEdges {
    /** Left and right edge of the visible rail, in viewport coordinates. */
    railLeft: number;
    railRight: number;
    /** Left and right edge of the active tab, in the same coordinates. */
    tabLeft: number;
    tabRight: number;
    /** Breathing room left next to the tab, so it does not sit flush. */
    gutter?: number;
}

/**
 * How far the tab rail has to scroll for the active tab to be readable.
 *
 * Negative scrolls left, positive right, zero means it already fits. The rail
 * scrolls rather than shrinking labels to icons, which on a phone leaves the
 * tab somebody is standing on off-screen: the screen then answers "where am I"
 * with the first four tabs, none of which is the current one.
 */
export const getTabRailScrollDelta = ({
    railLeft,
    railRight,
    tabLeft,
    tabRight,
    gutter = 16,
}: TabRailScrollEdges): number => {
    if (tabLeft < railLeft + gutter) return tabLeft - railLeft - gutter;
    if (tabRight > railRight - gutter) return tabRight - railRight + gutter;

    return 0;
};
