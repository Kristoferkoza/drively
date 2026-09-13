import { publicRoutes, searchRoutes } from '@/lib/routes';

// The complete list of ways the two search surfaces may differ. A sixth field
// means the split has come back under a new name: filters, results, map,
// comparison and funnel events are the same code on both surfaces on purpose.
export interface SchoolSearchCapabilities {
    /** `public` fetches through the ISR-friendly client, `session` the authenticated one. */
    fetcher: 'public' | 'session';
    /** Base path the result card builds school links from, without a trailing slash. */
    routePrefix: string;
    /** The in-app surface never sees the no-session case: its layout redirects first. */
    enrollWithoutSession: 'register' | 'checkout';
}

export const PUBLIC_SEARCH_CAPABILITIES: SchoolSearchCapabilities = {
    fetcher: 'public',
    routePrefix: publicRoutes.schoolsIndex.format(),
    enrollWithoutSession: 'register',
};

export const APP_SEARCH_CAPABILITIES: SchoolSearchCapabilities = {
    fetcher: 'session',
    routePrefix: searchRoutes.schools.format(),
    enrollWithoutSession: 'checkout',
};
