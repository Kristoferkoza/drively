import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { EXAM_SHEET_RESULT_LABELS } from '@/app/(dashboard)/szkoly/[slug]/kursanci/[courseuuid]/egzamin/[examuuid]/exam-sheet-schemas';

describe('EXAM_SHEET_RESULT_LABELS', () => {
    it('says the result is still missing before the exam, not that it is planned', () => {
        assert.equal(EXAM_SHEET_RESULT_LABELS.SCHEDULED, 'jeszcze brak');
    });

    it('names the outcome once there is one', () => {
        assert.equal(EXAM_SHEET_RESULT_LABELS.PASSED, 'Zdany');
        assert.equal(EXAM_SHEET_RESULT_LABELS.FAILED, 'Niezdany');
    });
});
