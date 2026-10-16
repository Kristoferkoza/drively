import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';

import {
    getOverflowMobileNavItems,
    getPrimaryMobileNavItems,
    getSidebarNavItems,
} from '@/app/(dashboard)/lib/constants';
import type { DashboardNavState } from '@/app/(dashboard)/lib/schemas';

const MARKETPLACE_VAR = 'NEXT_PUBLIC_FEATURE_MARKETPLACE';
const DRIVER_ZONE_VAR = 'NEXT_PUBLIC_FEATURE_DRIVER_ZONE';
const ORIGINAL = {
    [MARKETPLACE_VAR]: process.env[MARKETPLACE_VAR],
    [DRIVER_ZONE_VAR]: process.env[DRIVER_ZONE_VAR],
};

const baseNavState = (
    overrides: Partial<DashboardNavState> = {},
): DashboardNavState => ({
    hideLearningSection: false,
    unreadNotificationsCount: 0,
    schools: [],
    hasEnrollments: true,
    hasTheoryActivity: true,
    isPaymentAdmin: false,
    ...overrides,
});

afterEach(() => {
    for (const [name, value] of Object.entries(ORIGINAL)) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
    }
});

describe('mobile dashboard navigation with every module on', () => {
    beforeEach(() => {
        process.env[MARKETPLACE_VAR] = 'true';
        process.env[DRIVER_ZONE_VAR] = 'true';
    });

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

    it('gives staff work and their courses, as the navigation doc does', () => {
        const nav = baseNavState({
            schools: [
                {
                    uuid: 'f34a0f41-75ea-44d1-af86-227830bcb5d6',
                    slug: 'osk-demo',
                    name: 'OSK Demo',
                    dataScope: 'school',
                },
            ],
        });
        const primary = getPrimaryMobileNavItems(nav);
        const overflow = getOverflowMobileNavItems(nav);

        assert.deepEqual(
            primary.map((item) => item.key),
            ['home', 'work', 'myCourses', 'notifications'],
        );
        assert.ok(overflow.some((item) => item.key === 'myCalendar'));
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
            ['home', 'myCalendar', 'driverZone', 'notifications'],
        );
        assert.deepEqual(
            overflow.map((item) => item.key),
            ['profile'],
        );
    });
});

// The pilot sets neither variable, so the proxy answers 404 for the search and the driver
// zone, and no menu may point there.
describe('dashboard navigation in the pilot, with nothing enabled', () => {
    beforeEach(() => {
        delete process.env[MARKETPLACE_VAR];
        delete process.env[DRIVER_ZONE_VAR];
    });

    it('drops the driver zone and the search from the sidebar', () => {
        const keys = getSidebarNavItems(baseNavState()).map((item) => item.key);

        assert.deepEqual(keys, ['home', 'theory', 'myCourses', 'myCalendar']);
    });

    it('drops them from both halves of the bottom nav', () => {
        const nav = baseNavState();
        const primary = getPrimaryMobileNavItems(nav);
        const overflow = getOverflowMobileNavItems(nav);

        assert.deepEqual(
            primary.map((item) => item.key),
            ['home', 'myCourses', 'myCalendar', 'notifications'],
        );
        assert.deepEqual(
            overflow.map((item) => item.key),
            ['theory', 'profile'],
        );
    });

    it('lets the next tab take the seat the driver zone held', () => {
        const nav = baseNavState({
            hideLearningSection: true,
            hasEnrollments: false,
        });

        assert.deepEqual(
            getPrimaryMobileNavItems(nav).map((item) => item.key),
            ['home', 'myCalendar', 'notifications', 'profile'],
        );
        assert.deepEqual(getOverflowMobileNavItems(nav), []);
    });
});

describe('payment operations in the navigation', () => {
    it('gives the payment desk its operations in the sidebar and the bottom nav', () => {
        const nav = baseNavState({
            hasEnrollments: false,
            hasTheoryActivity: false,
            isPaymentAdmin: true,
        });

        assert.ok(
            getSidebarNavItems(nav).some(
                (item) => item.key === 'paymentOperations',
            ),
        );
        assert.ok(
            getPrimaryMobileNavItems(nav).some(
                (item) => item.key === 'paymentOperations',
            ),
        );
    });

    it('keeps it out of a menu without that permission', () => {
        const nav = baseNavState();

        assert.ok(
            ![
                ...getSidebarNavItems(nav),
                ...getPrimaryMobileNavItems(nav),
                ...getOverflowMobileNavItems(nav),
            ].some((item) => item.key === 'paymentOperations'),
        );
    });
});

describe('bottom nav labels', () => {
    it('calls notifications the same word everywhere', () => {
        const notifications = getPrimaryMobileNavItems({
            hideLearningSection: false,
            unreadNotificationsCount: 0,
            schools: [],
            hasEnrollments: true,
            hasTheoryActivity: true,
            isPaymentAdmin: false,
        }).find((item) => item.key === 'notifications');

        assert.equal(notifications?.label, 'Powiadomienia');
        assert.equal(
            notifications?.shortLabel ?? notifications?.label,
            'Powiadomienia',
        );
    });
});
