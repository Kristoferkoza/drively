import { BRAND_EMAIL } from '@/lib/brand';
import { isRouteDisabled } from '@/lib/feature-flags';
import { driverZoneRoutes, legalRoutes, publicRoutes } from '@/lib/routes';

export interface PublicSiteNavItem {
    href: string;
    label: string;
    /** Defaults to `href`. The driver zone has no public index, so its item links into the guide. */
    activePrefix?: string;
}

/** Never a bare string prefix: `/egzamin` must not match `/egzamin-teoretyczny`. */
export const isCurrentPublicRoute = (pathname: string, prefix: string) =>
    pathname === prefix || pathname.startsWith(`${prefix}/`);

/** Filtering the full list, not writing a shorter one, keeps the 2027 return a flag flip. */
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
    {
        href: legalRoutes.refunds.format(),
        label: 'Polityka zwrotów i rezygnacji',
    },
    { href: `mailto:${BRAND_EMAIL}`, label: BRAND_EMAIL },
];

// Two addresses that have to exist and that nobody browses to: Google Play
// requires a public one for account deletion, and the Hippocratic notice clause
// covers `react-leaflet`, which ships to the browser.
export const footerUtilityLinks: PublicSiteNavItem[] = [
    { href: legalRoutes.accountDeletion.format(), label: 'Usunięcie konta' },
    {
        href: legalRoutes.openSourceLicenses.format(),
        label: 'Licencje open source',
    },
];
