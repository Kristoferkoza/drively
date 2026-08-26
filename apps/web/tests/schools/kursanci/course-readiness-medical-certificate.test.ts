import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    courseReadinessUpdateSchema,
    rawCourseDocumentSchema,
} from '@/lib/course-readiness/schemas';

// QA-WEB-031: the office's medical-certificate expiry date follows the
// vehicle-inspection pattern - the date-picker adapter sends the wire string
// ("yyyy-MM-dd") or an empty string when cleared, and only the API layer
// turns the empty string into null before it reaches the backend's DateField.
const buildManualInput = (medicalCertificateValidUntil: string) => ({
    pkkNumber: '',
    pkkCompleted: false,
    pkkDownloaded: false,
    pkkReturned: false,
    medicalCertificateCompleted: false,
    medicalCertificateValidUntil,
    guardianConsentCompleted: false,
    psychologicalCertificateCompleted: false,
    theoryCompleted: false,
    theoryPassedInWord: false,
    firstAidCompleted: false,
    internalExamRequired: true,
    internalTheoryExamPassed: false,
    internalPracticalExamPassed: false,
    notes: '',
});

describe('courseReadinessUpdateSchema medicalCertificateValidUntil', () => {
    it('accepts the date-picker wire format', () => {
        const parsed = courseReadinessUpdateSchema.safeParse(
            buildManualInput('2027-01-15'),
        );

        assert.equal(parsed.success, true);
        if (!parsed.success) return;
        assert.equal(parsed.data.medicalCertificateValidUntil, '2027-01-15');
    });

    it('accepts an empty string for "no date recorded"', () => {
        const parsed = courseReadinessUpdateSchema.safeParse(
            buildManualInput(''),
        );

        assert.equal(parsed.success, true);
        if (!parsed.success) return;
        assert.equal(parsed.data.medicalCertificateValidUntil, '');
    });
});

describe('courseDocumentSchema validUntil', () => {
    const buildDocument = (validUntil: unknown) => ({
        uuid: '11111111-1111-4111-8111-111111111111',
        type: 'MEDICAL_CERTIFICATE',
        typeLabel: 'Orzeczenie lekarskie',
        typeDescription: 'Opis',
        status: 'ACCEPTED',
        required: true,
        documentNumber: '',
        note: '',
        verifiedAt: null,
        verifiedByName: '',
        attachments: [],
        latestAttachment: null,
        validUntil,
    });

    it('parses a recorded expiry date into a Date', () => {
        const parsed = rawCourseDocumentSchema.safeParse(
            buildDocument('2027-01-15'),
        );

        assert.equal(parsed.success, true);
        if (!parsed.success) return;
        assert.ok(parsed.data.validUntil instanceof Date);
    });

    it('stays null when the backend has nothing to report', () => {
        const parsed = rawCourseDocumentSchema.safeParse(buildDocument(null));

        assert.equal(parsed.success, true);
        if (!parsed.success) return;
        assert.equal(parsed.data.validUntil, null);
    });
});
