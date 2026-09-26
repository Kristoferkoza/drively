import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getExamSheetSignatureAvailability } from '@/app/(dashboard)/szkoly/[slug]/kursanci/[courseuuid]/egzamin/[examuuid]/lib/signature-availability';

describe('getExamSheetSignatureAvailability', () => {
    it('offers neither signature to someone who cannot manage exams', () => {
        assert.deepEqual(
            getExamSheetSignatureAvailability({
                examinerAssigned: true,
                status: 'PASSED',
                examinerSignedAt: null,
                studentSignedAt: null,
                canSign: false,
            }),
            {
                canSignAsExaminer: false,
                canConfirmStudent: false,
                needsExaminer: false,
            },
        );
    });

    it('offers neither signature before the exam has a result', () => {
        assert.deepEqual(
            getExamSheetSignatureAvailability({
                examinerAssigned: true,
                status: 'SCHEDULED',
                examinerSignedAt: null,
                studentSignedAt: null,
                canSign: true,
            }),
            {
                canSignAsExaminer: false,
                canConfirmStudent: false,
                needsExaminer: false,
            },
        );
    });

    it('offers only the examiner signature once a result is recorded', () => {
        assert.deepEqual(
            getExamSheetSignatureAvailability({
                examinerAssigned: true,
                status: 'FAILED',
                examinerSignedAt: null,
                studentSignedAt: null,
                canSign: true,
            }),
            {
                canSignAsExaminer: true,
                canConfirmStudent: false,
                needsExaminer: false,
            },
        );
    });

    it('offers only the student confirmation once the examiner has signed', () => {
        assert.deepEqual(
            getExamSheetSignatureAvailability({
                examinerAssigned: true,
                status: 'PASSED',
                examinerSignedAt: new Date('2026-06-01T10:00:00Z'),
                studentSignedAt: null,
                canSign: true,
            }),
            {
                canSignAsExaminer: false,
                canConfirmStudent: true,
                needsExaminer: false,
            },
        );
    });

    it('offers neither signature once both have signed', () => {
        assert.deepEqual(
            getExamSheetSignatureAvailability({
                examinerAssigned: true,
                status: 'PASSED',
                examinerSignedAt: new Date('2026-06-01T10:00:00Z'),
                studentSignedAt: new Date('2026-06-01T10:05:00Z'),
                canSign: true,
            }),
            {
                canSignAsExaminer: false,
                canConfirmStudent: false,
                needsExaminer: false,
            },
        );
    });

    it('asks for an examiner instead of offering a signature nobody may give', () => {
        assert.deepEqual(
            getExamSheetSignatureAvailability({
                examinerAssigned: false,
                status: 'PASSED',
                examinerSignedAt: null,
                studentSignedAt: null,
                canSign: true,
            }),
            {
                canSignAsExaminer: false,
                canConfirmStudent: false,
                needsExaminer: true,
            },
        );
    });
});
