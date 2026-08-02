import { existsSync } from 'node:fs';
import { join } from 'node:path';

import {
    ALL_TABS,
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

    it('holds the destinations the bar could not fit for a learner', () => {
        expect(keys(getOverflowTabs(nav()))).toEqual([
            'theory',
            'driverZone',
            'search',
            'profile',
        ]);
    });
});

describe('every destination has a screen', () => {
    // What the `planned` flag used to buy, without the bookkeeping. Until
    // L26-MOB-E01 an entry with no screen was marked planned and routed to a
    // placeholder; the driver zone was the last one, so the flag went away and
    // this took over the job it was really doing: catching a menu entry that
    // leads nowhere. The registry declares every one of these as a <Tabs.Screen>,
    // and a name with no route file registers a screen that does not exist.
    const tabsDir = join(__dirname, '..', '..', '..', 'app', '(app)', '(tabs)');

    it.each(ALL_TABS.map((item) => [item.key, item.name]))(
        '%s has a route file under app/(app)/(tabs)/',
        (_key, name) => {
            const asFile = existsSync(join(tabsDir, `${name}.tsx`));
            const asDirectory = existsSync(join(tabsDir, name, 'index.tsx'));
            expect(asFile || asDirectory).toBe(true);
        },
    );

    it('addresses a destination by its route file name', () => {
        const profile = ALL_TABS.find((item) => item.key === 'profile');
        expect(profile && tabHref(profile)).toBe('/profil');

        const driverZone = ALL_TABS.find((item) => item.key === 'driverZone');
        expect(driverZone && tabHref(driverZone)).toBe('/strefa-kierowcy');

        // The one exception: the index route is addressed as the root.
        const home = ALL_TABS.find((item) => item.key === 'home');
        expect(home && tabHref(home)).toBe('/');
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
