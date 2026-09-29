import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    capabilitiesSchema,
    dataScopeSchema,
} from '@/lib/work-permissions/schemas';

// The backend emits `roleLabel` and the UI renders it verbatim; label parity is tested
// in the backend. The client owns only the shape of the emitted fields.
describe('resolved authorization schemas accept the backend shape', () => {
    it('dataScopeSchema parses the emitted attributes', () => {
        const parsed = dataScopeSchema.parse('school');
        assert.equal(parsed, 'school');
    });

    it('capabilitiesSchema parses the resolved module/action tree', () => {
        const parsed = capabilitiesSchema.parse({
            modules: { lessons: { view: true, manage: false } },
            actions: { view_lesson_documentation: true },
        });
        assert.equal(parsed.modules.lessons?.view, true);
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
