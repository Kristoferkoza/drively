import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getOverflowMobileNavItems,
    getPrimaryMobileNavItems,
} from '@/app/(dashboard)/lib/constants';
import type { DashboardNavState } from '@/app/(dashboard)/lib/schemas';

const baseNavState = (
    overrides: Partial<DashboardNavState> = {},
): DashboardNavState => ({
    hideLearningSection: false,
    unreadNotificationsCount: 0,
    schools: [],
    hasEnrollments: true,
    hasTheoryActivity: true,
    ...overrides,
});

describe('mobile dashboard navigation', () => {
    it('keeps four direct bottom nav tabs and moves remaining learner views to overflow', () => {
        const nav = baseNavState();
        const primary = getPrimaryMobileNavItems(nav);
        const overflow = getOverflowMobileNavItems(nav);

        assert.deepEqual(
            primary.map((item) => item.key),
            ['home', 'myCourses', 'myCalendar', 'notifications'],
        );
        assert.equal(primary.length, 4);
        assert.deepEqual(
            overflow.map((item) => item.key),
            ['theory', 'driverZone', 'search', 'profile'],
        );
    });

    it('prioritizes work for users connected to a school', () => {
        const nav = baseNavState({
            schools: [
                {
                    uuid: 'f34a0f41-75ea-44d1-af86-227830bcb5d6',
                    slug: 'osk-demo',
                    name: 'OSK Demo',
                },
            ],
        });
        const primary = getPrimaryMobileNavItems(nav);
        const overflow = getOverflowMobileNavItems(nav);

        assert.deepEqual(
            primary.map((item) => item.key),
            ['home', 'work', 'myCalendar', 'notifications'],
        );
        assert.ok(overflow.some((item) => item.key === 'myCourses'));
        assert.ok(overflow.some((item) => item.key === 'profile'));
    });

    it('keeps search reachable from mobile overflow when learning is visible', () => {
        const nav = baseNavState();
        const overflow = getOverflowMobileNavItems(nav);

        assert.ok(overflow.some((item) => item.key === 'search'));
    });

    it('hides learner-only overflow items when learning section is hidden', () => {
        const nav = baseNavState({
            hideLearningSection: true,
            hasEnrollments: false,
        });
        const primary = getPrimaryMobileNavItems(nav);
        const overflow = getOverflowMobileNavItems(nav);

        assert.deepEqual(
            primary.map((item) => item.key),
            ['home', 'myCalendar', 'notifications', 'driverZone'],
        );
        assert.deepEqual(
            overflow.map((item) => item.key),
            ['profile'],
        );
    });
});
