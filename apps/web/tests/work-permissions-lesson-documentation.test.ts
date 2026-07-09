import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    hasPermissionGroup,
    workPermissionsSchema,
} from '@/lib/work-permissions';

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

    it('groups documentation access separately from generic lesson management', () => {
        assert.equal(
            hasPermissionGroup(
                INSTRUCTOR_WORK_PERMISSIONS,
                'lessonDocumentationView',
            ),
            true,
        );
        assert.equal(
            hasPermissionGroup(
                EMPTY_WORK_PERMISSIONS,
                'lessonDocumentationView',
            ),
            false,
        );
        assert.equal(
            hasPermissionGroup(
                MANAGER_WORK_PERMISSIONS,
                'lessonDocumentationAuditLogView',
            ),
            true,
        );
        assert.equal(
            hasPermissionGroup(
                MANAGER_WORK_PERMISSIONS,
                'lessonDocumentationCorrect',
            ),
            true,
        );
    });
});
