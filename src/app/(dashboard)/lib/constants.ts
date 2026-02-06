import {
    Bell,
    BookOpen,
    Briefcase,
    Home,
    LibraryBig,
    Search,
    User,
} from 'lucide-react';

import type { DashboardNavState } from './schemas';

interface NavItem {
    key: string;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    href: string | ((nav: DashboardNavState) => string);
    show: (nav: DashboardNavState) => boolean;
    badge?: (nav: DashboardNavState) => number | null;
    mobile: 'tab' | 'hidden';
    tabPriority?: number;
}

export interface NavSubItem {
    key: string;
    label: string;
    href: string;
}

const resolveHref = (href: NavItem['href'], nav: DashboardNavState) =>
    typeof href === 'function' ? href(nav) : href;

const hasSchools = (nav: DashboardNavState) => nav.schools.length > 0;

const getWorkTargetSchoolId = (nav: DashboardNavState) =>
    nav.activeSchoolId ??
    (nav.schools.length === 1 ? (nav.schools[0]?.id ?? null) : null);

/**
 * Mobile-friendly: if exactly one school -> go straight to it.
 * Otherwise -> go to the schools list (/szkoly).
 */
const workHref = (nav: DashboardNavState) => {
    const id = getWorkTargetSchoolId(nav);
    return id ? `/szkoly/${id}` : '/szkoly';
};

const navItems: NavItem[] = [
    {
        key: 'home',
        icon: Home,
        label: 'Strona główna',
        href: '/strona-glowna',
        show: () => true,
        mobile: 'tab',
        tabPriority: 0,
    },
    {
        key: 'work',
        icon: Briefcase,
        label: 'Praca',
        href: workHref,
        show: (nav) => hasSchools(nav),
        mobile: 'tab',
        tabPriority: 10,
    },
    {
        key: 'theory',
        icon: BookOpen,
        label: 'Nauka teorii',
        href: '/teoria',
        show: (nav) => !nav.hideLearningSection,
        mobile: 'tab',
        tabPriority: 10,
    },
    {
        key: 'educationOffer',
        icon: LibraryBig,
        label: 'Oferta edukacyjna',
        href: '/oferta-edukacyjna',
        show: (nav) => nav.canBrowseEducationOffer,
        mobile: 'tab',
        tabPriority: 20,
    },
    {
        key: 'search',
        icon: Search,
        label: 'Wyszukiwarka',
        href: '/wyszukiwarka',
        show: (nav) => !nav.hideLearningSection,
        mobile: 'hidden',
    },
    {
        key: 'notifications',
        icon: Bell,
        label: 'Powiadomienia',
        href: '/powiadomienia',
        show: () => true,
        badge: (nav) =>
            nav.unreadNotificationsCount > 0
                ? nav.unreadNotificationsCount
                : null,
        mobile: 'tab',
        tabPriority: 90,
    },
    {
        key: 'profile',
        icon: User,
        label: 'Profil',
        href: '/profil',
        show: () => true,
        mobile: 'tab',
        tabPriority: 95,
    },
];

const desktopKeys = ['home', 'theory', 'educationOffer', 'search'] as const;
const mobileKeys = [
    'home',
    'work',
    'theory',
    'educationOffer',
    'notifications',
    'profile',
] as const;

const byKey = (key: string) => navItems.find((i) => i.key === key)!;

export const getSidebarNavItems = (nav: DashboardNavState) => {
    return desktopKeys
        .map(byKey)
        .filter((item) => item.show(nav))
        .map((item) => ({ ...item, href: resolveHref(item.href, nav) }));
};

export const getSidebarBottomItems = (nav: DashboardNavState) => {
    const bottom = ['notifications', 'profile'].map(byKey);
    return bottom
        .filter((item) => item.show(nav))
        .map((item) => ({ ...item, href: resolveHref(item.href, nav) }));
};

export const getMobileNavItems = (nav: DashboardNavState) => {
    const visibleTabs = mobileKeys
        .map(byKey)
        .filter((item) => item.mobile === 'tab')
        .filter((item) => item.show(nav))
        .sort((a, b) => (a.tabPriority ?? 999) - (b.tabPriority ?? 999));

    const filtered = hasSchools(nav)
        ? visibleTabs.filter((i) => i.key !== 'theory')
        : visibleTabs.filter((i) => i.key !== 'work');

    return filtered
        .slice(0, 5)
        .map((item) => ({ ...item, href: resolveHref(item.href, nav) }));
};

/**
 * Desktop-only: school subitems under "Praca".
 */
export const getWorkSchoolSubItems = (nav: DashboardNavState): NavSubItem[] => {
    return nav.schools.map((s) => ({
        key: `school-${s.id}`,
        label: s.name,
        href: `/szkoly/${s.id}`,
    }));
};
