import { BRAND_EMAIL } from '@/lib/brand';
import { isRouteDisabled } from '@/lib/feature-flags';
import { driverZoneRoutes, legalRoutes, publicRoutes } from '@/lib/routes';

export interface PublicSiteNavItem {
    href: string;
    label: string;
    /**
     * Pathname prefix that marks this item current (QA-DESIGN-052). Defaults
     * to `href`. The driver zone has no public index page to link to (its hub
     * route is panel-only), so its item links into the guide while still
     * reading as current anywhere under `/strefa-kierowcy`.
     */
    activePrefix?: string;
}

/**
 * Exact match, or a real path segment below it, never a bare string prefix
 * that would also match e.g. `/egzamin-teoretyczny` for `/egzamin`. Mirrors
 * `(dashboard)/lib/utils.ts`'s isRouteActive.
 */
export const isCurrentPublicRoute = (pathname: string, prefix: string) =>
    pathname === prefix || pathname.startsWith(`${prefix}/`);

/**
 * Both lists name every section the site has and then drop what the pilot has
 * switched off, through the same predicate the proxy answers 404 with
 * (SCOPE-01). Filtering the full list rather than writing a shorter one keeps
 * the 2027 return a flag flip instead of an archaeology job.
 */
const reachable = (item: PublicSiteNavItem): boolean =>
    !isRouteDisabled(item.href);

export const publicNavItems: PublicSiteNavItem[] = [
    { href: publicRoutes.theoryExam.format(), label: 'Egzamin teoretyczny' },
    { href: publicRoutes.schoolsIndex.format(), label: 'Znajdź szkołę' },
    { href: publicRoutes.forSchools.format(), label: 'Dla szkół jazdy' },
    {
        href: driverZoneRoutes.learnerJourney.format(),
        label: 'Strefa kierowcy',
        activePrefix: driverZoneRoutes.hub.format(),
    },
].filter(reachable);

export const footerMainLinks: PublicSiteNavItem[] = [
    { href: publicRoutes.theoryExam.format(), label: 'Egzamin teoretyczny' },
    { href: publicRoutes.schoolsIndex.format(), label: 'Szkoły jazdy' },
    { href: publicRoutes.forSchools.format(), label: 'Dla szkół jazdy' },
    {
        href: driverZoneRoutes.learnerJourney.format(),
        label: 'Strefa kierowcy',
    },
].filter(reachable);

export const footerLegalLinks: PublicSiteNavItem[] = [
    { href: legalRoutes.privacy.format(), label: 'Polityka prywatności' },
    { href: legalRoutes.terms.format(), label: 'Regulamin' },
    {
        href: legalRoutes.courseTerms.format(),
        label: 'Warunki uczestnictwa w kursie',
    },
    { href: `mailto:${BRAND_EMAIL}`, label: BRAND_EMAIL },
];

/**
 * Two pages that have to be reachable, and that nobody browses to.
 *
 * `/usuniecie-konta` exists because Google Play requires a public HTTPS
 * address where an account can be deleted without signing in, and because the
 * GDPR right to erasure needs somewhere to point. `/licencje` exists because
 * the Hippocratic 2.1 notice clause covers `react-leaflet`, which ships to the
 * browser. Both requirements are about the address existing, not about the
 * footer advertising it next to the terms a buyer actually reads, so they sit
 * on their own line below the copyright.
 */
export const footerUtilityLinks: PublicSiteNavItem[] = [
    { href: legalRoutes.accountDeletion.format(), label: 'Usunięcie konta' },
    {
        href: legalRoutes.openSourceLicenses.format(),
        label: 'Licencje open source',
    },
];
