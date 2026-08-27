import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    SCHOOL_PAYMENTS_UNAVAILABLE_MESSAGE,
    getCoursePurchaseUnavailableReason,
    getCourseSaleBlockedReason,
} from '@/app/(dashboard)/wyszukiwarka/kursy/[uuid]/lib/course-purchase-availability';
import type { SchoolCourse } from '@/app/(dashboard)/wyszukiwarka/kursy/[uuid]/lib/schemas';

const course = (overrides: Partial<SchoolCourse> = {}): SchoolCourse => ({
    uuid: '11111111-1111-4111-8111-111111111111',
    name: 'Kurs kat. B',
    category: 'B',
    theoryHours: 30,
    firstAidHours: 4,
    practiceHours: 30,
    price: 3900,
    schoolUuid: '22222222-2222-4222-8222-222222222222',
    variants: [],
    theoryOptions: [],
    serviceAddons: [],
    instructors: [],
    requirements: {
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
    },
    seatsLeft: null,
    schoolAcceptsPayments: true,
    ...overrides,
});

// QA-WEB-083: the seller-account-active check used to live only inside the
// final enrollment call, so this reason had no branch for it at all before
// the fix, letting a visitor configure a whole checkout for a school that
// cannot take money.
describe('getCoursePurchaseUnavailableReason', () => {
    it('leaves a purchasable offer alone', () => {
        assert.equal(getCoursePurchaseUnavailableReason(course()), null);
    });

    it('blocks a school that cannot accept payments, even with open seats', () => {
        const reason = getCoursePurchaseUnavailableReason(
            course({ schoolAcceptsPayments: false, seatsLeft: 5 }),
        );

        assert.equal(reason, SCHOOL_PAYMENTS_UNAVAILABLE_MESSAGE);
    });

    it('reports the sold-out offer first, ahead of the payments block (L26-MKT-04)', () => {
        const reason = getCoursePurchaseUnavailableReason(
            course({ schoolAcceptsPayments: false, seatsLeft: 0 }),
        );

        assert.match(reason ?? '', /Brak wolnych miejsc/);
    });

    it('still blocks an eligibility requirement once payments are available', () => {
        const reason = getCoursePurchaseUnavailableReason(
            course({
                schoolAcceptsPayments: true,
                requirements: {
                    ...course().requirements,
                    status: 'MISSING_BIRTH_DATE',
                    canStartCourse: false,
                },
            }),
        );

        assert.match(reason ?? '', /datę urodzenia/);
    });
});

// QA-WEB-083: the anonymous public offer page (no account, no known profile)
// reads only this narrower reason, not the full purchase-unavailable one,
// because an eligibility requirement depends on knowing who is asking and
// must not block someone the backend has not actually evaluated yet.
describe('getCourseSaleBlockedReason', () => {
    it('leaves a purchasable offer alone', () => {
        assert.equal(getCourseSaleBlockedReason(course()), null);
    });

    it('blocks a school that cannot accept payments', () => {
        assert.equal(
            getCourseSaleBlockedReason(
                course({ schoolAcceptsPayments: false }),
            ),
            SCHOOL_PAYMENTS_UNAVAILABLE_MESSAGE,
        );
    });

    it('blocks a sold-out offer ahead of the payments block', () => {
        const reason = getCourseSaleBlockedReason(
            course({ schoolAcceptsPayments: false, seatsLeft: 0 }),
        );

        assert.match(reason ?? '', /Brak wolnych miejsc/);
    });

    it('does not consider eligibility at all, unlike the full reason', () => {
        const reason = getCourseSaleBlockedReason(
            course({
                schoolAcceptsPayments: true,
                seatsLeft: 5,
                requirements: {
                    ...course().requirements,
                    status: 'MISSING_BIRTH_DATE',
                    canStartCourse: false,
                },
            }),
        );

        assert.equal(reason, null);
    });
});
