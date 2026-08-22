import { routePath } from './path';

/**
 * Documents a user is asked to accept, or told to read, before paying.
 *
 * They live in one registry because the defect this fixes was a consent
 * checkbox linking to `/warunki-kursu`, a route nobody had written: the
 * checkout asked for agreement to terms that returned a 404, on the only path
 * money flows through. A hardcoded href cannot be checked; a registry entry
 * can, and `tests/routes/legal-routes.test.ts` checks every one of these has a
 * page behind it.
 */
export const legalRoutes = {
    terms: routePath('/regulamin'),
    privacy: routePath('/polityka-prywatnosci'),
    courseTerms: routePath('/warunki-kursu'),
    refunds: routePath('/polityka-zwrotow'),
    accountDeletion: routePath('/usuniecie-konta'),
    openSourceLicenses: routePath('/licencje'),
} as const;
