import { routePath } from './path';

// One registry: a consent checkbox linked to a route nobody had written, on the
// only path money flows through. A hardcoded href cannot be checked, and the
// route test checks every entry here.
export const legalRoutes = {
    terms: routePath('/regulamin'),
    privacy: routePath('/polityka-prywatnosci'),
    courseTerms: routePath('/warunki-kursu'),
    refunds: routePath('/polityka-zwrotow'),
    accountDeletion: routePath('/usuniecie-konta'),
    openSourceLicenses: routePath('/licencje'),
} as const;
