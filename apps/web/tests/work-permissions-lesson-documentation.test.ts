import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    hasCapability,
    workPermissionsSchema,
} from '@/lib/work-permissions';

import { buildSchoolPolicy } from './helpers/schoolPolicy';

describe('lesson documentation work permissions', () => {
    it('keeps lesson documentation permissions in presets and schema', () => {
        assert.equal(
            workPermissionsSchema.parse(EMPTY_WORK_PERMISSIONS)
                .canViewLessonDocumentation,
            false,
        );
        assert.equal(
            INSTRUCTOR_WORK_PERMISSIONS.canViewLessonDocumentation,
            true,
        );
        assert.equal(INSTRUCTOR_WORK_PERMISSIONS.canViewTeachingNotes, true);
        assert.equal(
            MANAGER_WORK_PERMISSIONS.canExportLessonDocumentation,
            true,
        );
        assert.equal(
            MANAGER_WORK_PERMISSIONS.canViewLessonDocumentationAuditLog,
            true,
        );
        assert.equal(
            MANAGER_WORK_PERMISSIONS.canCorrectLessonDocumentation,
            true,
        );
        assert.equal(
            INSTRUCTOR_WORK_PERMISSIONS.canCorrectLessonDocumentation,
            false,
        );
    });

    it('keeps documentation access separate from generic lesson management', () => {
        // WHICH keys resolve each documentation action is backend-owned since
        // ABAC-04 (apps/schools/capabilities.py, tests/schools/test_capabilities.py
        // — including the instructor preset reaching view/sign but not correct).
        // What the web still owns, and what breaks silently if it regresses, is
        // that lessons:manage never stands in for a documentation action.
        const lessonManager = buildSchoolPolicy(['lessons:manage']);

        assert.equal(
            hasCapability(lessonManager.capabilities, 'lessons:manage'),
            true,
        );
        for (const action of [
            'action:view_lesson_documentation',
            'action:view_lesson_documentation_audit',
            'action:correct_lesson_documentation',
            'action:export_lesson_documentation',
        ] as const) {
            assert.equal(
                hasCapability(lessonManager.capabilities, action),
                false,
                action,
            );
        }
    });
});
