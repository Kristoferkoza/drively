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
} from 'lucide-react';

import {
    calendarRoutes,
    driverZoneRoutes,
    myCourseRoutes,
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

    // Learner
    {
        key: 'myCourses',
        icon: ClipboardList,
        label: 'Moje kursy',
        href: myCourseRoutes.list.format(),
        show: (nav) => !nav.hideLearningSection,
        mobile: 'tab',
        tabPriority: 15,
    },
    {
        key: 'myCalendar',
        icon: CalendarDays,
        label: 'Mój kalendarz',
        href: calendarRoutes.root.format(),
        show: () => true,
        mobile: 'tab',
        tabPriority: 18,
    },
    {
        key: 'theory',
        icon: BookOpen,
        label: 'Nauka teorii',
        href: theoryRoutes.dashboard.format(),
        show: (nav) => !nav.hideLearningSection,
        mobile: 'tab',
        tabPriority: 20,
    },
    {
        key: 'driverZone',
        icon: Compass,
        label: 'Strefa kierowcy',
        href: driverZoneRoutes.hub.format(),
        show: () => true,
        mobile: 'tab',
        tabPriority: 30,
    },
    {
        key: 'search',
        icon: Search,
        label: 'Wyszukiwarka',
        href: searchRoutes.root.format(),
        show: (nav) => !nav.hideLearningSection,
        mobile: 'hidden',
    },

    // Bottom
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
    'theory',
    'myCourses',
    'myCalendar',
    'driverZone',
    'search',
] as const;
const mobileKeys = [
    'home',
    'work',
    'myCourses',
    'myCalendar',
    'theory',
    'driverZone',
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

/**
 * Mobile:
 * - always keep notifications + profile
 * - choose up to 3 other tabs
 * - keep Work OR Theory (not both)
 */
export const getMobileNavItems = (nav: DashboardNavState) => {
    const MAX_TABS = 5;

    const fixedKeys = ['notifications', 'profile'] as const;
    const fixed = fixedKeys
        .map(byKey)
        .filter((item) => item.mobile === 'tab')
        .filter((item) => item.show(nav));

    const candidateKeys = mobileKeys.filter(
        (k) => !fixedKeys.includes(k as (typeof fixedKeys)[number]),
    );

    const candidates = candidateKeys
        .map(byKey)
        .filter((item) => item.mobile === 'tab')
        .filter((item) => item.show(nav))
        .sort((a, b) => (a.tabPriority ?? 999) - (b.tabPriority ?? 999));

    // Keep mobile simple: Work OR Theory
    const simplified = hasSchools(nav)
        ? candidates.filter((i) => i.key !== 'theory')
        : candidates.filter((i) => i.key !== 'work');

    const slots = Math.max(0, MAX_TABS - fixed.length);
    const selected = simplified.slice(0, slots);

    return [...selected, ...fixed].map((item) => ({
        ...item,
        href: resolveHref(item.href, nav),
    }));
};

export const getWorkSchoolSubItems = (nav: DashboardNavState): NavSubItem[] => {
    return nav.schools.map((s) => ({
        key: `school-${s.uuid}`,
        label: s.name,
        href: schoolRoutes.dashboard.format({ schoolUuid: s.uuid }),
    }));
};
