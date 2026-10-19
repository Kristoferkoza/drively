import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getAmendmentFieldDescription,
    getAmendmentFieldName,
    getAmendmentValueInput,
    joinAmendmentDateTime,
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

describe('the amendment value', () => {
    it('takes a date and a time through the pickers, any other field as text', () => {
        assert.equal(getAmendmentValueInput('lessonDate'), 'date');
        assert.equal(getAmendmentValueInput('startedAt'), 'dateTime');
        assert.equal(getAmendmentValueInput('endedAt'), 'dateTime');
        assert.equal(getAmendmentValueInput('status'), 'status');
        assert.equal(getAmendmentValueInput('kilometers'), 'text');
    });

    it('sends a date with a time in the form the backend reads as local time', () => {
        assert.equal(
            joinAmendmentDateTime('2026-06-29', '09:00'),
            '2026-06-29 09:00',
        );
    });

    it('sends nothing until both the date and the time are chosen', () => {
        assert.equal(joinAmendmentDateTime('2026-06-29', ''), '');
        assert.equal(joinAmendmentDateTime('', '09:00'), '');
    });
});
