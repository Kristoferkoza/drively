import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { rawDashboardNavStateSchema } from '@/app/(dashboard)/lib/schemas';

const rawNavState = (overrides: Record<string, unknown> = {}) => ({
    hide_learning_section: false,
    unread_notifications_count: 0,
    schools: [],
    has_enrollments: false,
    has_theory_activity: false,
    is_payment_admin: false,
    ...overrides,
});

describe('dashboard nav state', () => {
    it('carries whether the user has touched theory', () => {
        // The home screen decides on this flag whether to show a theory block
        // at all, so a missing one would silently mean "never learned".
        const parsed = rawDashboardNavStateSchema.parse(
            rawNavState({ has_theory_activity: true }),
        );

        assert.equal(parsed.hasTheoryActivity, true);
    });

    it('refuses a response that left the flag out', () => {
        const raw = rawNavState();
        delete (raw as Record<string, unknown>).has_theory_activity;

        assert.throws(() => rawDashboardNavStateSchema.parse(raw));
    });

    it('carries whether the account runs payment operations', () => {
        const parsed = rawDashboardNavStateSchema.parse(
            rawNavState({ is_payment_admin: true }),
        );

        assert.equal(parsed.isPaymentAdmin, true);
    });

    it('carries the reach each membership has at its school', () => {
        // The school switcher labels every entry with it. Without it here the
        // switcher had to fetch the full membership list for this one field, so
        // a panel route asked two endpoints for the same schools.
        const parsed = rawDashboardNavStateSchema.parse(
            rawNavState({
                schools: [
                    {
                        uuid: 'f34a0f41-75ea-44d1-af86-227830bcb5d6',
                        slug: 'osk-demo',
                        name: 'OSK Demo',
                        dataScope: 'branches',
                    },
                ],
            }),
        );

        assert.equal(parsed.schools[0]?.dataScope, 'branches');
    });
});
