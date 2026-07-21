import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    capabilitiesSchema,
    roleAttributesSchema,
} from '@/lib/work-permissions/schemas';

// The role label is no longer derived on the client (ABAC-01 slice 7 removed
// getMembershipAccessLabel): the backend emits `roleLabel` on the session
// membership endpoints and the UI renders it verbatim. Label-value parity is
// now pinned solely by the backend test
// tests/schools/test_membership_authorization_serializer.py. What the client
// still owns is the shape contract of the emitted fields, tested below.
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
