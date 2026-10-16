import {
    Bell,
    BookOpen,
    Briefcase,
    CalendarDays,
    ClipboardList,
    Compass,
    Home,
    Search,
    User,
    Wallet,
} from 'lucide-react';

import { isRouteDisabled } from '@/lib/feature-flags';
import {
    calendarRoutes,
    dashboardRoutes,
    driverZoneRoutes,
    myCourseRoutes,
    paymentRoutes,
    schoolRoutes,
    searchRoutes,
    theoryRoutes,
} from '@/lib/routes';

import type { DashboardNavState } from './schemas';
import { hasSchools, resolveHref, workHref } from './utils';

interface NavItem {
    key: string;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    /** Compact label for the mobile bottom bar; full `label` stays the accessible name. */
    shortLabel?: string;
    href: string | ((nav: DashboardNavState) => string);
    show: (nav: DashboardNavState) => boolean;
    badge?: (nav: DashboardNavState) => number | null;
    mobile: 'tab' | 'overflow' | 'hidden';
    tabPriority?: number;
}

export interface ResolvedNavItem {
    key: string;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    shortLabel?: string;
    href: string;
    badge?: (nav: DashboardNavState) => number | null;
}

export interface NavSubItem {
    key: string;
    label: string;
    href: string;
}

const navItems: NavItem[] = [
    {
        key: 'home',
        icon: Home,
        label: 'Strona główna',
        shortLabel: 'Start',
        href: dashboardRoutes.home.format(),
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
        key: 'paymentOperations',
        icon: Wallet,
        label: 'Operacje płatności',
        shortLabel: 'Płatności',
        href: paymentRoutes.operationsAdmin.format(),
        show: (nav) => nav.isPaymentAdmin,
        mobile: 'tab',
        tabPriority: 12,
    },

    // Learner
    {
        key: 'myCourses',
        icon: ClipboardList,
        label: 'Moje kursy',
        shortLabel: 'Kursy',
        href: myCourseRoutes.list.format(),
        show: (nav) => !nav.hideLearningSection,
        mobile: 'tab',
        tabPriority: 15,
    },
    {
        key: 'myCalendar',
        icon: CalendarDays,
        label: 'Mój kalendarz',
        shortLabel: 'Kalendarz',
        href: calendarRoutes.root.format(),
        show: () => true,
        mobile: 'tab',
        tabPriority: 18,
    },
    {
        key: 'theory',
        icon: BookOpen,
        label: 'Nauka teorii',
        shortLabel: 'Teoria',
        href: theoryRoutes.dashboard.format(),
        show: (nav) => !nav.hideLearningSection,
        mobile: 'tab',
        tabPriority: 20,
    },
    {
        key: 'driverZone',
        icon: Compass,
        label: 'Strefa kierowcy',
        shortLabel: 'Strefa',
        href: driverZoneRoutes.hub.format(),
        show: () => true,
        mobile: 'tab',
        tabPriority: 30,
    },
    {
        key: 'search',
        icon: Search,
        label: 'Wyszukiwarka',
        shortLabel: 'Szukaj',
        href: searchRoutes.root.format(),
        show: (nav) => !nav.hideLearningSection,
        mobile: 'overflow',
        tabPriority: 40,
    },

    // Bottom
    {
        key: 'notifications',
        icon: Bell,
        label: 'Powiadomienia',
        href: dashboardRoutes.notifications.format(),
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
        href: dashboardRoutes.profile.format(),
        show: () => true,
        mobile: 'tab',
        tabPriority: 95,
    },
];

const desktopKeys = [
    'home',
    'paymentOperations',
    'theory',
    'myCourses',
    'myCalendar',
    'driverZone',
    'search',
] as const;
const mobileKeys = [
    'home',
    'work',
    'paymentOperations',
    'myCourses',
    'myCalendar',
    'theory',
    'driverZone',
    'search',
    'notifications',
    'profile',
] as const;

const MOBILE_DIRECT_TABS_LIMIT = 4;

const byKey = (key: string) => navItems.find((i) => i.key === key)!;

// `show` is what this account is owed; the pilot switch is what the deployment
// has. Filtering on the resolved address keeps the menu in step with the proxy,
// which answers 404 for the same routes.
const isShown = (item: NavItem, nav: DashboardNavState): boolean =>
    item.show(nav) && !isRouteDisabled(resolveHref(item.href, nav));

const resolveNavItem = (
    item: NavItem,
    nav: DashboardNavState,
): ResolvedNavItem => ({
    ...item,
    href: resolveHref(item.href, nav),
});

export const getSidebarNavItems = (nav: DashboardNavState) => {
    return desktopKeys
        .map(byKey)
        .filter((item) => isShown(item, nav))
        .map((item) => resolveNavItem(item, nav));
};

export const getSidebarBottomItems = (nav: DashboardNavState) => {
    const bottom = ['notifications', 'profile'].map(byKey);
    return bottom
        .filter((item) => isShown(item, nav))
        .map((item) => resolveNavItem(item, nav));
};

const getVisibleMobileCandidates = (nav: DashboardNavState) => {
    return mobileKeys
        .map(byKey)
        .filter((item) => item.mobile !== 'hidden')
        .filter((item) => isShown(item, nav));
};

// Home, what the reader came to do, and what waits for them; the fourth seat
// goes by bar order, so a learner gets the calendar and staff their courses
// (docs/features/mobile-navigation.md, as the app's own bar does).
const getPreferredPrimaryMobileKeys = (nav: DashboardNavState) => [
    'home',
    hasSchools(nav) ? 'work' : 'myCourses',
    'notifications',
];

const byTabPriority = (a: NavItem, b: NavItem) =>
    (a.tabPriority ?? 999) - (b.tabPriority ?? 999);

export const getPrimaryMobileNavItems = (
    nav: DashboardNavState,
): ResolvedNavItem[] => {
    const visibleItems = getVisibleMobileCandidates(nav);
    const preferredKeys = getPreferredPrimaryMobileKeys(nav);
    const selected: NavItem[] = [];

    preferredKeys.forEach((key) => {
        const item = visibleItems.find((candidate) => candidate.key === key);
        if (item) selected.push(item);
    });

    const selectedKeys = new Set(selected.map((item) => item.key));
    const fallbackItems = visibleItems
        .filter((item) => item.mobile === 'tab')
        .filter((item) => !selectedKeys.has(item.key))
        .sort(byTabPriority);

    // Preference decides which tabs are direct, bar order where they sit.
    return [...selected, ...fallbackItems]
        .slice(0, MOBILE_DIRECT_TABS_LIMIT)
        .sort(byTabPriority)
        .map((item) => resolveNavItem(item, nav));
};

export const getOverflowMobileNavItems = (
    nav: DashboardNavState,
): ResolvedNavItem[] => {
    const primaryKeys = new Set(
        getPrimaryMobileNavItems(nav).map((item) => item.key),
    );

    return getVisibleMobileCandidates(nav)
        .filter((item) => !primaryKeys.has(item.key))
        .sort((a, b) => (a.tabPriority ?? 999) - (b.tabPriority ?? 999))
        .map((item) => resolveNavItem(item, nav));
};

export const getWorkSchoolSubItems = (nav: DashboardNavState): NavSubItem[] => {
    return nav.schools.map((s) => ({
        key: `school-${s.uuid}`,
        label: s.name,
        href: schoolRoutes.dashboard.format({ schoolSlug: s.slug }),
    }));
};
