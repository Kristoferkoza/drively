import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
} from '@/lib/work-permissions/presets';
import {
    capabilitiesSchema,
    roleAttributesSchema,
} from '@/lib/work-permissions/schemas';
import { getMembershipAccessLabel } from '@/lib/work-permissions/utils';

// Same truth table as the backend test
// tests/schools/test_membership_authorization_serializer.py. The backend
// `roleLabel` (ABAC-01 slice 6) must equal this client heuristic for every case,
// so the contract slice can swap the client derivation for the emitted field
// without changing any label. Keep the two tables in sync.
describe('getMembershipAccessLabel parity with backend roleLabel', () => {
    it('all keys resolve to full access', () => {
        assert.equal(
            getMembershipAccessLabel(MANAGER_WORK_PERMISSIONS),
            'Pełny dostęp',
        );
    });

    it('a manager key without full access resolves to Manager', () => {
        assert.equal(
            getMembershipAccessLabel({
                ...EMPTY_WORK_PERMISSIONS,
                canManageStaff: true,
            }),
            'Manager',
        );
    });

    it('an office key without manager resolves to Biuro', () => {
        assert.equal(
            getMembershipAccessLabel({
                ...EMPTY_WORK_PERMISSIONS,
                canManageStudents: true,
            }),
            'Biuro',
        );
    });

    it('manager precedes office when both hold', () => {
        assert.equal(
            getMembershipAccessLabel({
                ...EMPTY_WORK_PERMISSIONS,
                canManageStaff: true,
                canManageStudents: true,
            }),
            'Manager',
        );
    });

    it('the instructor preset resolves to Instruktor', () => {
        assert.equal(
            getMembershipAccessLabel(INSTRUCTOR_WORK_PERMISSIONS),
            'Instruktor',
        );
    });

    it('empty permissions resolve to a custom label', () => {
        assert.equal(
            getMembershipAccessLabel(EMPTY_WORK_PERMISSIONS),
            'Dostęp niestandardowy',
        );
    });
});

describe('resolved authorization schemas accept the backend shape', () => {
    it('roleAttributesSchema parses the emitted attributes', () => {
        const parsed = roleAttributesSchema.parse({
            isOwner: true,
            isManager: true,
            isOffice: true,
            isInstructor: true,
        });
        assert.equal(parsed.isOwner, true);
    });

    it('capabilitiesSchema parses the resolved module/action tree', () => {
        const parsed = capabilitiesSchema.parse({
            modules: { lessons: { view: true, manage: false } },
            actions: { view_lesson_documentation: true },
        });
        assert.equal(parsed.modules.lessons.view, true);
        assert.equal(parsed.actions.view_lesson_documentation, true);
    });

    it('capabilitiesSchema rejects a non-boolean capability', () => {
        assert.throws(() =>
            capabilitiesSchema.parse({
                modules: { lessons: { view: 'yes', manage: false } },
                actions: {},
            }),
        );
    });
});
