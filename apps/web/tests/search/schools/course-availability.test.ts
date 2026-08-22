import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { resolveCourseAvailability } from '@/components/school-profile/course-availability';
import {
    APP_SEARCH_CAPABILITIES,
    PUBLIC_SEARCH_CAPABILITIES,
} from '@/components/school-search/capabilities';

import type { LicenseEligibility } from '@/lib/category/schemas';

const eligibility = (
    overrides: Partial<LicenseEligibility> = {},
): LicenseEligibility => ({
    status: 'ELIGIBLE',
    minAgeYears: 17,
    eligibleFrom: null,
    licenseAgeDate: null,
    canStartCourse: true,
    canObtainLicense: true,
    requiresGuardianConsent: false,
    requiresMedicalCertificate: true,
    requiresPsychologicalCertificate: false,
    requiresExistingLicenseCategory: null,
    requiredDocuments: [],
    legalNotes: [],
    ...overrides,
});

describe('resolveCourseAvailability', () => {
    it('leaves an eligible course alone on both surfaces', () => {
        for (const capabilities of [
            PUBLIC_SEARCH_CAPABILITIES,
            APP_SEARCH_CAPABILITIES,
        ]) {
            const result = resolveCourseAvailability(
                eligibility(),
                capabilities,
            );
            assert.equal(result.isDisabled, false);
            assert.equal(result.reason, null);
        }
    });

    it('blocks a signed-in learner whose profile has no birth date', () => {
        const result = resolveCourseAvailability(
            eligibility({
                status: 'MISSING_BIRTH_DATE',
                canStartCourse: false,
            }),
            APP_SEARCH_CAPABILITIES,
        );

        assert.equal(result.isDisabled, true);
        assert.match(result.reason ?? '', /datę urodzenia/);
    });

    it('does not call a course unavailable to a visitor with no profile', () => {
        // The backend answers MISSING_BIRTH_DATE for anyone anonymous, which is
        // "we do not know your age", not "you may not take this course". The
        // age gate belongs at enrolment, where the account exists.
        const result = resolveCourseAvailability(
            eligibility({
                status: 'MISSING_BIRTH_DATE',
                canStartCourse: false,
            }),
            PUBLIC_SEARCH_CAPABILITIES,
        );

        assert.equal(result.isDisabled, false);
        assert.equal(result.reason, null);
    });

    it('still blocks a real requirement on the public catalogue', () => {
        const result = resolveCourseAvailability(
            eligibility({
                status: 'REQUIRES_EXISTING_LICENSE',
                canStartCourse: false,
                requiresExistingLicenseCategory: 'B',
            }),
            PUBLIC_SEARCH_CAPABILITIES,
        );

        assert.equal(result.isDisabled, true);
        assert.match(result.reason ?? '', /prawa jazdy kat\. B/);
    });
});
