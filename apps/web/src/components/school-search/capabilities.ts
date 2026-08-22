/**
 * The complete list of ways the two search surfaces may differ.
 *
 * There are exactly five differences between the public catalogue and the
 * in-app search (design doc §3.1), and this type is where four of them live;
 * the fifth is the shell, which the route group already handles for free.
 * Adding a sixth field here means the split has come back under a new name:
 * everything else - filters, results, map, comparison, funnel events - is the
 * same code running on both surfaces on purpose.
 */
export interface SchoolSearchCapabilities {
    /**
     * `public` fetches anonymously through the ISR-friendly client, `session`
     * through the authenticated one. Same endpoint either way.
     */
    fetcher: 'public' | 'session';
    /** Base path the result card builds school links from, without a trailing slash. */
    routePrefix: string;
    /**
     * What the enrol button does for a visitor with no session. The public
     * surface sends them to registration and returns them to the offer; the
     * in-app surface never sees this case, because its layout already
     * redirects an anonymous visitor to sign-in.
     */
    enrollWithoutSession: 'register' | 'checkout';
}

export const PUBLIC_SEARCH_CAPABILITIES: SchoolSearchCapabilities = {
    fetcher: 'public',
    routePrefix: '/szkoly-jazdy',
    enrollWithoutSession: 'register',
};

export const APP_SEARCH_CAPABILITIES: SchoolSearchCapabilities = {
    fetcher: 'session',
    routePrefix: '/wyszukiwarka/szkoly',
    enrollWithoutSession: 'checkout',
};
