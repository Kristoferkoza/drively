import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getExamSheetSignatureAvailability } from '@/app/(dashboard)/szkoly/[slug]/kursanci/[courseuuid]/egzamin/[examuuid]/lib/signature-availability';

describe('getExamSheetSignatureAvailability', () => {
    it('offers no signature to someone who cannot manage exams', () => {
        assert.deepEqual(
            getExamSheetSignatureAvailability({
                examinerAssigned: true,
                status: 'PASSED',
                examinerSignedAt: null,
                canSign: false,
            }),
            {
                canSignAsExaminer: false,
                needsExaminer: false,
            },
        );
    });

    it('offers no signature before the exam has a result', () => {
        assert.deepEqual(
            getExamSheetSignatureAvailability({
                examinerAssigned: true,
                status: 'SCHEDULED',
                examinerSignedAt: null,
                canSign: true,
            }),
            {
                canSignAsExaminer: false,
                needsExaminer: false,
            },
        );
    });

    it('offers the examiner signature once a result is recorded', () => {
        assert.deepEqual(
            getExamSheetSignatureAvailability({
                examinerAssigned: true,
                status: 'FAILED',
                examinerSignedAt: null,
                canSign: true,
            }),
            {
                canSignAsExaminer: true,
                needsExaminer: false,
            },
        );
    });

    it('offers nothing more once the examiner has signed', () => {
        assert.deepEqual(
            getExamSheetSignatureAvailability({
                examinerAssigned: true,
                status: 'PASSED',
                examinerSignedAt: new Date('2026-06-01T10:00:00Z'),
                canSign: true,
            }),
            {
                canSignAsExaminer: false,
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
                canSign: true,
            }),
            {
                canSignAsExaminer: false,
                needsExaminer: true,
            },
        );
    });
});
