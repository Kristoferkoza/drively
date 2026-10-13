import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getAmendmentFieldDescription,
    getAmendmentFieldName,
} from '@/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/lesson-documentation/lesson-documentation-amendment-fields';

const fields = { lessonDate: 'Data lekcji', kilometers: 'Kilometry' };

describe('the amendment field', () => {
    it('starts empty when several fields are offered, never on the first', () => {
        assert.equal(getAmendmentFieldName(fields, ''), '');
    });

    it('keeps a field the server offers', () => {
        assert.equal(getAmendmentFieldName(fields, 'kilometers'), 'kilometers');
    });

    it('clears a field the server stopped offering', () => {
        assert.equal(getAmendmentFieldName(fields, 'status'), '');
    });

    it('describes no field with the empty hint', () => {
        assert.deepEqual(getAmendmentFieldDescription(''), {
            helper: '',
            placeholder: '',
        });
    });
});
