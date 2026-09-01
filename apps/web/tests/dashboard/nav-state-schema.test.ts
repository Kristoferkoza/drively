import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { rawDashboardNavStateSchema } from '@/app/(dashboard)/lib/schemas';

const rawNavState = (overrides: Record<string, unknown> = {}) => ({
    hide_learning_section: false,
    unread_notifications_count: 0,
    schools: [],
    has_enrollments: false,
    has_theory_activity: false,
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
});
