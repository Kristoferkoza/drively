import {
    ALL_TABS,
    findPlannedTab,
    getOverflowTabs,
    getPrimaryTabs,
    tabHref,
    type MobileNavState,
} from './tabs';

const nav = (overrides: Partial<MobileNavState> = {}): MobileNavState => ({
    isStaff: false,
    unreadNotifications: 0,
    ...overrides,
});

const keys = (items: { key: string }[]) => items.map((item) => item.key);

describe('getPrimaryTabs', () => {
    it('gives a learner home, courses, calendar and notifications', () => {
        // Teoria moved to "Więcej" when the calendar was built (L26-MOB-D01).
        // Its priority (18) was chosen while it was still planned and put it
        // deliberately between courses and theory, so building it is what that
        // decision was waiting for rather than a reordering done in passing.
        expect(keys(getPrimaryTabs(nav()))).toEqual([
            'home',
            'courses',
            'calendar',
            'notifications',
        ]);
    });

    it('replaces theory with work for school staff', () => {
        expect(keys(getPrimaryTabs(nav({ isStaff: true })))).toEqual([
            'home',
            'work',
            'courses',
            'notifications',
        ]);
    });

    it('never shows the work tab to a learner', () => {
        expect(keys(getPrimaryTabs(nav()))).not.toContain('work');
        expect(keys(getOverflowTabs(nav()))).not.toContain('work');
    });

    it('keeps at most four direct tabs, leaving room for the overflow entry', () => {
        expect(getPrimaryTabs(nav()).length).toBeLessThanOrEqual(4);
        expect(getPrimaryTabs(nav({ isStaff: true })).length).toBe(4);
    });

    it('orders the bar by priority, not by how a tab was picked', () => {
        // notifications is a preferred key but belongs last on the bar.
        const bar = keys(getPrimaryTabs(nav()));
        expect(bar.indexOf('notifications')).toBe(bar.length - 1);
    });
});

describe('getOverflowTabs', () => {
    it('holds what the bar could not fit, without repeating it', () => {
        const state = nav({ isStaff: true });
        const primary = keys(getPrimaryTabs(state));
        const overflow = keys(getOverflowTabs(state));

        expect(overflow).toEqual([
            'calendar',
            'theory',
            'driverZone',
            'search',
            'profile',
        ]);
        expect(overflow.some((key) => primary.includes(key))).toBe(false);
    });

    it('lists the destinations mobile has not built yet', () => {
        // Leaving them out would read as "this product has no driver zone"
        // rather than "not on the phone yet", which is what the web panel
        // contradicts. The calendar left this group in L26-MOB-D01.
        expect(keys(getOverflowTabs(nav()))).toEqual([
            'theory',
            'driverZone',
            'search',
            'profile',
        ]);
    });
});

describe('planned destinations', () => {
    it('never take a slot on the bar', () => {
        for (const state of [nav(), nav({ isStaff: true })]) {
            const planned = getPrimaryTabs(state).filter(
                (item) => item.state === 'planned',
            );
            expect(planned).toEqual([]);
        }
    });

    it('are not registered as tab screens, having no route file', () => {
        expect(ALL_TABS.every((item) => item.state === 'built')).toBe(true);
    });

    it('route to the shared placeholder, built ones to their own screen', () => {
        const driverZone = findPlannedTab('strefa-kierowcy');
        expect(driverZone && tabHref(driverZone)).toBe(
            '/wkrotce/strefa-kierowcy',
        );

        // The calendar is no longer one of them, and that is the point of
        // L26-MOB-D01: it has its own screen now.
        expect(findPlannedTab('kalendarz')).toBeUndefined();

        const profile = ALL_TABS.find((item) => item.key === 'profile');
        expect(profile && tabHref(profile)).toBe('/profil');

        const home = ALL_TABS.find((item) => item.key === 'home');
        expect(home && tabHref(home)).toBe('/');
    });

    it('answers nothing for a segment that is not a planned destination', () => {
        expect(findPlannedTab('profil')).toBeUndefined();
        expect(findPlannedTab('nie-ma-takiej')).toBeUndefined();
    });
});

describe('notifications badge', () => {
    const badgeFor = (state: MobileNavState) =>
        getPrimaryTabs(state)
            .find((item) => item.key === 'notifications')
            ?.badge?.(state) ?? null;

    it('counts unread notifications', () => {
        expect(badgeFor(nav({ unreadNotifications: 3 }))).toBe(3);
    });

    it('shows nothing at zero rather than a "0" dot', () => {
        expect(badgeFor(nav({ unreadNotifications: 0 }))).toBeNull();
    });
});
