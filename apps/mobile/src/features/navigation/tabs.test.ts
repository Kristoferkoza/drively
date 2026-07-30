import { getOverflowTabs, getPrimaryTabs, type MobileNavState } from './tabs';

const nav = (overrides: Partial<MobileNavState> = {}): MobileNavState => ({
    isStaff: false,
    unreadNotifications: 0,
    ...overrides,
});

const keys = (items: { key: string }[]) => items.map((item) => item.key);

describe('getPrimaryTabs', () => {
    it('gives a learner home, courses, theory and notifications', () => {
        expect(keys(getPrimaryTabs(nav()))).toEqual([
            'home',
            'courses',
            'theory',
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

        expect(overflow).toEqual(['theory', 'profile']);
        expect(overflow.some((key) => primary.includes(key))).toBe(false);
    });

    it('leaves the learner only the profile', () => {
        expect(keys(getOverflowTabs(nav()))).toEqual(['profile']);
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
