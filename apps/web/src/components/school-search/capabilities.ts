// The complete list of ways the two search surfaces may differ. There are
// exactly five, four of which live in this type; the fifth is the shell, which
// the route group handles. A sixth field here means the split has come back
// under a new name: filters, results, map, comparison and funnel events are the
// same code running on both surfaces on purpose.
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
