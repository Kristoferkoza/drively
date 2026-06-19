/** Removes trailing slashes from a href string. */
export const normalizeHref = (href: string): string => {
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
