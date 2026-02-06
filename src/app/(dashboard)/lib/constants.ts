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

    // Can be static or computed from nav state (e.g. active school id)
    href: string | ((nav: DashboardNavState) => string);

    // UI visibility rule (authorization is still enforced by backend)
    show: (nav: DashboardNavState) => boolean;

    // Optional badge (e.g. unread notifications)
    badge?: (nav: DashboardNavState) => number | null;

    // Mobile placement: we keep only a few items visible
    mobile: 'tab' | 'hidden';
    tabPriority?: number;
}

const resolveHref = (href: NavItem['href'], nav: DashboardNavState) =>
    typeof href === 'function' ? href(nav) : href;

const hasSchools = (nav: DashboardNavState) => (nav.schools?.count ?? 0) > 0;

const getActiveSchoolId = (nav: DashboardNavState) =>
    nav.schools.activeSchoolId ?? nav.uiPrefs.activeSchoolId ?? null;

// You can tweak these routes to match your app
const workHref = (nav: DashboardNavState) => {
    const id = getActiveSchoolId(nav);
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
        show: (nav) => !nav.uiPrefs.hideLearningSection,
        mobile: 'tab',
        tabPriority: 10,
    },
    {
        key: 'educationOffer',
        icon: LibraryBig,
        label: 'Oferta edukacyjna',
        href: '/oferta-edukacyjna',
        show: (nav) => nav.global.canBrowseEducationOffer,
        mobile: 'tab',
        tabPriority: 20,
    },
    {
        key: 'search',
        icon: Search,
        label: 'Wyszukiwarka',
        href: '/wyszukiwarka',
        show: (nav) => !nav.uiPrefs.hideLearningSection,
        mobile: 'hidden', // too much for mobile bottom bar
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

const desktopKeys = [
    'home',
    'work',
    'theory',
    'educationOffer',
    'search',
] as const;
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

// Keep max 5 tabs on mobile; prefer Work over Theory if user has schools.
export const getMobileNavItems = (nav: DashboardNavState) => {
    const visibleTabs = mobileKeys
        .map(byKey)
        .filter((item) => item.mobile === 'tab')
        .filter((item) => item.show(nav))
        .sort((a, b) => (a.tabPriority ?? 999) - (b.tabPriority ?? 999));

    const filtered = hasSchools(nav)
        ? visibleTabs.filter((i) => i.key !== 'theory') // drop theory when Work exists
        : visibleTabs.filter((i) => i.key !== 'work'); // drop work when no schools

    return filtered
        .slice(0, 5)
        .map((item) => ({ ...item, href: resolveHref(item.href, nav) }));
};

export const getSidebarBottomItems = (nav: DashboardNavState) => {
    const bottom = ['notifications', 'profile'].map(byKey);
    return bottom
        .filter((item) => item.show(nav))
        .map((item) => ({ ...item, href: resolveHref(item.href, nav) }));
};
