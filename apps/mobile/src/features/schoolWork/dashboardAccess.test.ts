import { buildSchoolPolicy } from '@/test';

import { canSeeDashboardSummary } from './dashboardAccess';

describe('canSeeDashboardSummary', () => {
    it('is true when any summary section is viewable, false for a pure instructor', () => {
        expect(
            canSeeDashboardSummary(
                buildSchoolPolicy(['students:view']).capabilities,
            ),
        ).toBe(true);
        // Gates the (heavier) dashboard fetch away from users who see no numbers.
        expect(
            canSeeDashboardSummary(
                buildSchoolPolicy(['lessons:view']).capabilities,
            ),
        ).toBe(false);
    });
});
