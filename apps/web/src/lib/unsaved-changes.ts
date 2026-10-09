interface ClickedLink {
    href: string;
    target: string;
    download: boolean;
}

/**
 * The in-app address a clicked link leads to, or null when following it does
 * not leave this page through the router (new tab, download, another site,
 * the same address).
 */
export const getGuardedNavigationHref = (
    link: ClickedLink,
    currentHref: string,
): string | null => {
    if ((link.target && link.target !== '_self') || link.download) return null;

    const next = new URL(link.href, currentHref);
    const current = new URL(currentHref);
    // Another site unloads this page, which the browser's own prompt covers.
    if (next.origin !== current.origin) return null;
    if (next.pathname === current.pathname && next.search === current.search) {
        return null;
    }

    return `${next.pathname}${next.search}${next.hash}`;
};
