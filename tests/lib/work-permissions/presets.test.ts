import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
} from '@/lib/work-permissions/presets';

// Mirrors tests/schools/test_work_permission_presets.py in the backend. Keep the
// two in sync — the backend preset is the one persisted on instructor approval.
const INSTRUCTOR_ENABLED_PERMISSIONS = new Set([
    'canTeachLessons',
    'canViewLessons',
    'canViewLessonDocumentation',
    'canSignLessonDocumentation',
    'canViewTeachingNotes',
    'canEditTeachingNotes',
    'canViewStudents',
    'canViewExams',
    'canViewDocuments',
    'canViewVehicles',
    'canViewPricing',
    'canViewReviews',
    'canViewSchoolSettings',
]);

const enabledKeys = (permissions: Record<string, boolean>): Set<string> =>
    new Set(
        Object.entries(permissions)
            .filter(([, value]) => value)
            .map(([key]) => key),
    );

describe('work permission presets', () => {
    it('instructor preset enables exactly the agreed permissions', () => {
        assert.deepEqual(
            enabledKeys(INSTRUCTOR_WORK_PERMISSIONS),
            INSTRUCTOR_ENABLED_PERMISSIONS,
        );
    });

    it('manager preset enables every permission', () => {
        assert.ok(Object.values(MANAGER_WORK_PERMISSIONS).every(Boolean));
    });

    it('presets cover the same permission keys', () => {
        const expected = new Set(Object.keys(EMPTY_WORK_PERMISSIONS));
        assert.deepEqual(
            new Set(Object.keys(INSTRUCTOR_WORK_PERMISSIONS)),
            expected,
        );
        assert.deepEqual(
            new Set(Object.keys(MANAGER_WORK_PERMISSIONS)),
            expected,
        );
    });
});
