import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { financePaymentSchema } from '@/app/(dashboard)/szkoly/[slug]/finanse/lib/schemas';

const { studentName, studentEmail } = financePaymentSchema.shape;

describe('who paid, on the finance overview', () => {
    it('accepts the empty name and address a reader without the student list gets', () => {
        assert.equal(studentName.parse(''), '');
        assert.equal(studentEmail.parse(''), '');
    });

    it('still refuses an address that is neither empty nor an address', () => {
        assert.equal(studentEmail.safeParse('ewa').success, false);
    });
});
