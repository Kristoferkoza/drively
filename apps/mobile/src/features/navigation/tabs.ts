import {
    Bell,
    BookOpen,
    Briefcase,
    CalendarDays,
    Compass,
    GraduationCap,
    House,
    Search,
    User,
    type LucideIcon,
} from 'lucide-react-native';

import { tabRoutes } from '@/lib/routes';

// Which tabs the bottom bar shows, mirroring the web BottomNav: nine destinations,
// five thumb-sized slots, and a set that depends on who is looking. Four direct tabs
// plus an overflow entry, so a school employee gets a work tab.

export type MobileNavState = {
    /** Active staff at at least one school (ActiveSchoolProvider says so). */
    isStaff: boolean;
    unreadNotifications: number;
};

export type MobileNavItem = {
    /** Also the tab's entry in the route registry, so a tab cannot lack an address. */
    key: keyof typeof tabRoutes;
    /** The route file under `app/(app)/(tabs)/`, which is also the screen name. */
    name: string;
    /** Full name, always the accessible name. */
    label: string;
    /** Compact label for the bar, where the full one would truncate. */
    shortLabel?: string;
    icon: LucideIcon;
    show: (nav: MobileNavState) => boolean;
    /** Bar order, and the tiebreak when the preferred keys leave a slot free. */
    tabPriority: number;
    badge?: (nav: MobileNavState) => number | null;
};

const NAV_ITEMS: MobileNavItem[] = [
    {
        key: 'home',
        name: 'index',
        label: 'Start',
        icon: House,
        show: () => true,
        tabPriority: 0,
    },
    {
        key: 'work',
        name: 'praca',
        label: 'Praca',
        icon: Briefcase,
        show: (nav) => nav.isStaff,
        tabPriority: 10,
    },
    {
        key: 'courses',
        name: 'kursy',
        label: 'Kursy',
        icon: BookOpen,
        show: () => true,
        tabPriority: 15,
    },
    {
        key: 'theory',
        name: 'teoria',
        label: 'Teoria',
        icon: GraduationCap,
        show: () => true,
        tabPriority: 20,
    },
    {
        key: 'calendar',
        name: 'kalendarz',
        label: 'Mój kalendarz',
        shortLabel: 'Kalendarz',
        icon: CalendarDays,
        show: () => true,
        tabPriority: 18,
    },
    {
        key: 'driverZone',
        name: 'strefa-kierowcy',
        label: 'Strefa kierowcy',
        shortLabel: 'Strefa',
        icon: Compass,
        show: () => true,
        tabPriority: 30,
    },
    {
        key: 'search',
        name: 'wyszukiwarka',
        label: 'Wyszukiwarka',
        shortLabel: 'Szukaj',
        icon: Search,
        show: () => true,
        tabPriority: 40,
    },
    {
        key: 'notifications',
        name: 'powiadomienia',
        label: 'Powiadomienia',
        icon: Bell,
        show: () => true,
        tabPriority: 90,
        badge: (nav) =>
            nav.unreadNotifications > 0 ? nav.unreadNotifications : null,
    },
    {
        key: 'profile',
        name: 'profil',
        label: 'Profil',
        icon: User,
        show: () => true,
        tabPriority: 95,
    },
];

// Four, as on web: a fifth direct tab would sit next to the overflow entry and
// leave six targets on a 360dp bar.
const DIRECT_TABS_LIMIT = 4;

const byPriority = (a: MobileNavItem, b: MobileNavItem) =>
    a.tabPriority - b.tabPriority;

// Every tab that can ever appear, in bar order. The layout declares all of them
// as screens (registering a screen is not the same as showing a tab) and lets
// getPrimaryTabs decide which ones the bar draws.
export const ALL_TABS: MobileNavItem[] = [...NAV_ITEMS].sort(byPriority);

/** The word under the icon on the bar. */
export const barLabel = (item: MobileNavItem) => item.shortLabel ?? item.label;

/** Where a menu entry goes. */
export function tabHref(item: MobileNavItem): string {
    return tabRoutes[item.key].format();
}

// The one destination that must be reachable in a single tap for each kind of
// user: home, the thing they came to do, and what is waiting for them. Everyone
// else fills the remaining slot by priority.
const preferredKeys = (nav: MobileNavState) => [
    'home',
    nav.isStaff ? 'work' : 'courses',
    'notifications',
];

const visibleItems = (nav: MobileNavState) =>
    NAV_ITEMS.filter((item) => item.show(nav));

export function getPrimaryTabs(nav: MobileNavState): MobileNavItem[] {
    const visible = visibleItems(nav);
    const preferred = preferredKeys(nav)
        .map((key) => visible.find((item) => item.key === key))
        .filter((item): item is MobileNavItem => item !== undefined);

    const takenKeys = new Set(preferred.map((item) => item.key));
    const fill = visible
        .filter((item) => !takenKeys.has(item.key))
        .sort(byPriority);

    // Sorted after selection, not before: preference decides WHICH tabs are
    // direct, priority decides where they sit. Without this the notifications
    // tab lands mid-bar for a learner, ahead of Teoria.
    return [...preferred, ...fill].slice(0, DIRECT_TABS_LIMIT).sort(byPriority);
}

export function getOverflowTabs(nav: MobileNavState): MobileNavItem[] {
    const primaryKeys = new Set(getPrimaryTabs(nav).map((item) => item.key));
    return visibleItems(nav)
        .filter((item) => !primaryKeys.has(item.key))
        .sort(byPriority);
}
