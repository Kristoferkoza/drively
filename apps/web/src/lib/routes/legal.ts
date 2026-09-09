import { routePath } from './path';

// One registry, because the defect this fixes was a consent checkbox linking to
// a route nobody had written: the checkout asked for agreement to terms that
// returned a 404, on the only path money flows through. A hardcoded href cannot
// be checked; `tests/routes/legal-routes.test.ts` checks every entry here.
export const legalRoutes = {
    terms: routePath('/regulamin'),
    privacy: routePath('/polityka-prywatnosci'),
    courseTerms: routePath('/warunki-kursu'),
    refunds: routePath('/polityka-zwrotow'),
    accountDeletion: routePath('/usuniecie-konta'),
    openSourceLicenses: routePath('/licencje'),
} as const;
