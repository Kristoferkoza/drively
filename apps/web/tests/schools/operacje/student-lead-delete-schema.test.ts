import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { studentLeadDeleteSchema } from '@/app/(dashboard)/szkoly/[slug]/operacje/zapytania/student-lead-schemas';

/**
 * Deleting an inquiry at its author's request is separate from statuses and retention:
 * the action parses only the two fields that identify the row.
 */

describe('studentLeadDeleteSchema', () => {
    it('accepts the school slug and inquiry uuid', () => {
        const result = studentLeadDeleteSchema.safeParse({
            schoolSlug: 'torun-osk-przeslo',
            leadUuid: 'a5e6f6e2-1a2b-4c3d-9e8f-1234567890ab',
        });

        assert.equal(result.success, true);
    });

    it('rejects a missing school slug', () => {
        const result = studentLeadDeleteSchema.safeParse({
            schoolSlug: '',
            leadUuid: 'a5e6f6e2-1a2b-4c3d-9e8f-1234567890ab',
        });

        assert.equal(result.success, false);
    });

    it('rejects a missing inquiry uuid', () => {
        const result = studentLeadDeleteSchema.safeParse({
            schoolSlug: 'torun-osk-przeslo',
            leadUuid: '',
        });

        assert.equal(result.success, false);
    });
});
