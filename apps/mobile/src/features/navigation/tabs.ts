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

// Which tabs the bottom bar shows, mirroring the web BottomNav
// (apps/web/src/app/(dashboard)/lib/constants.ts). Web solved the same problem
// first: nine destinations, five thumb-sized slots, and a set of them that
// depends on who is looking. The answer there is four direct tabs picked from a
// preference list plus an overflow entry holding the rest, and it is the answer
// here — a school employee gets a "Praca" tab instead of reaching the panel
// through a row buried in the profile screen.
//
// The destination list is the same as web's. Three of them (calendar, driver
// zone, search) have no mobile screen yet and are marked `planned`: they stay in
// the menu and open a "w przygotowaniu" screen, so the menu describes the
// product rather than this build.

export type MobileNavState = {
    /** Active staff at at least one school (ActiveSchoolProvider says so). */
    isStaff: boolean;
    unreadNotifications: number;
};

export type MobileNavItem = {
    key: string;
    /**
     * For a built destination: the route file under app/(app)/(tabs)/, which is
     * also the <Tabs.Screen> name. For a planned one: the segment under
     * /wkrotce/.
     */
    name: string;
    /**
     * Whether the screen exists yet. A planned destination is listed in "Więcej"
     * and opens the shared "w przygotowaniu" screen, because a capability the
     * web panel has and mobile does not is worth naming: leaving it out of the
     * menu reads as "this product has no calendar" rather than "not here yet".
     */
    state: 'built' | 'planned';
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
        state: 'built',
        label: 'Start',
        icon: House,
        show: () => true,
        tabPriority: 0,
    },
    {
        key: 'work',
        name: 'praca',
        state: 'built',
        label: 'Praca',
        icon: Briefcase,
        show: (nav) => nav.isStaff,
        tabPriority: 10,
    },
    {
        key: 'courses',
        name: 'kursy',
        state: 'built',
        label: 'Kursy',
        icon: BookOpen,
        show: () => true,
        tabPriority: 15,
    },
    {
        key: 'theory',
        name: 'teoria',
        state: 'built',
        label: 'Teoria',
        icon: GraduationCap,
        show: () => true,
        tabPriority: 20,
    },
    {
        key: 'calendar',
        name: 'kalendarz',
        state: 'planned',
        label: 'Mój kalendarz',
        shortLabel: 'Kalendarz',
        icon: CalendarDays,
        show: () => true,
        tabPriority: 18,
    },
    {
        key: 'driverZone',
        name: 'strefa-kierowcy',
        state: 'planned',
        label: 'Strefa kierowcy',
        shortLabel: 'Strefa',
        icon: Compass,
        show: () => true,
        tabPriority: 30,
    },
    {
        key: 'search',
        name: 'wyszukiwarka',
        state: 'planned',
        label: 'Wyszukiwarka',
        shortLabel: 'Szukaj',
        icon: Search,
        show: () => true,
        tabPriority: 40,
    },
    {
        key: 'notifications',
        name: 'powiadomienia',
        state: 'built',
        label: 'Powiadomienia',
        shortLabel: 'Alerty',
        icon: Bell,
        show: () => true,
        tabPriority: 90,
        badge: (nav) =>
            nav.unreadNotifications > 0 ? nav.unreadNotifications : null,
    },
    {
        key: 'profile',
        name: 'profil',
        state: 'built',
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
// getPrimaryTabs decide which ones the bar draws. Planned destinations are not
// here: they have no route file under (tabs), so declaring them would register a
// screen that does not exist.
export const ALL_TABS: MobileNavItem[] = NAV_ITEMS.filter(
    (item) => item.state === 'built',
).sort(byPriority);

/** Where a menu entry goes. Planned ones land on the shared placeholder. */
export function tabHref(item: MobileNavItem): string {
    if (item.state === 'planned') return `/wkrotce/${item.name}`;
    return item.name === 'index' ? '/' : `/${item.name}`;
}

/** Looks up a planned destination by its /wkrotce/ segment. */
export function findPlannedTab(name: string): MobileNavItem | undefined {
    return NAV_ITEMS.find(
        (item) => item.state === 'planned' && item.name === name,
    );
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
    // A thumb-sized slot on the bar is the scarcest space in the app; a screen
    // that only says "w przygotowaniu" does not get one.
    const visible = visibleItems(nav).filter((item) => item.state === 'built');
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
