import { BRAND_EMAIL } from '@/lib/brand';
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

export const publicNavItems: PublicSiteNavItem[] = [
    { href: publicRoutes.theoryExam.format(), label: 'Egzamin teoretyczny' },
    { href: publicRoutes.schoolsIndex.format(), label: 'Znajdź szkołę' },
    { href: publicRoutes.forSchools.format(), label: 'Dla szkół jazdy' },
    {
        href: driverZoneRoutes.learnerJourney.format(),
        label: 'Strefa kierowcy',
        activePrefix: driverZoneRoutes.hub.format(),
    },
];

export const footerMainLinks: PublicSiteNavItem[] = [
    { href: publicRoutes.theoryExam.format(), label: 'Egzamin teoretyczny' },
    { href: publicRoutes.schoolsIndex.format(), label: 'Szkoły jazdy' },
    { href: publicRoutes.forSchools.format(), label: 'Dla szkół jazdy' },
    {
        href: driverZoneRoutes.learnerJourney.format(),
        label: 'Strefa kierowcy',
    },
];

export const footerLegalLinks: PublicSiteNavItem[] = [
    { href: legalRoutes.privacy.format(), label: 'Polityka prywatności' },
    { href: legalRoutes.terms.format(), label: 'Regulamin' },
    {
        href: legalRoutes.courseTerms.format(),
        label: 'Warunki uczestnictwa w kursie',
    },
    { href: legalRoutes.accountDeletion.format(), label: 'Usunięcie konta' },
    {
        href: legalRoutes.openSourceLicenses.format(),
        label: 'Licencje open source',
    },
    { href: `mailto:${BRAND_EMAIL}`, label: BRAND_EMAIL },
];
