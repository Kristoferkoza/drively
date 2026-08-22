import { BRAND_EMAIL } from '@/lib/brand';
import { legalRoutes, publicRoutes } from '@/lib/routes';

export interface PublicSiteNavItem {
    href: string;
    label: string;
}

export const publicNavItems: PublicSiteNavItem[] = [
    { href: publicRoutes.theoryExam.format(), label: 'Egzamin teoretyczny' },
    { href: publicRoutes.schoolsIndex.format(), label: 'Znajdź szkołę' },
    { href: publicRoutes.forSchools.format(), label: 'Dla szkół jazdy' },
];

export const footerMainLinks: PublicSiteNavItem[] = [
    { href: publicRoutes.theoryExam.format(), label: 'Egzamin teoretyczny' },
    { href: publicRoutes.schoolsIndex.format(), label: 'Szkoły jazdy' },
    { href: publicRoutes.forSchools.format(), label: 'Dla szkół jazdy' },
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
