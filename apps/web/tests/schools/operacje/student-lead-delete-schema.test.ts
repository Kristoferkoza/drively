import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { studentLeadDeleteSchema } from '@/app/(dashboard)/szkoly/[slug]/operacje/zapytania/student-lead-schemas';

/**
 * QA-WEB-052: deleting an inquiry at the request of the person who left it,
 * independent of the school's status buttons and of the 24-month retention
 * job. The delete action parses exactly the two fields that identify the row
 * to erase, nothing about a status.
 */

describe('studentLeadDeleteSchema', () => {
    it('accepts the school slug and inquiry uuid', () => {
        const result = studentLeadDeleteSchema.safeParse({
            schoolSlug: 'torun-start',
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
            schoolSlug: 'torun-start',
            leadUuid: '',
        });

        assert.equal(result.success, false);
    });
});
