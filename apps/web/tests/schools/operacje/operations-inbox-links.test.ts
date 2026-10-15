import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getOperationsInboxItemHref } from '@/app/(dashboard)/szkoly/[slug]/operacje/lib/schemas';

const slug = 'warszawa-autowera';
const SUBJECT = '11111111-2222-3333-4444-555555555555';

const LESSON = '66666666-7777-8888-9999-000000000000';

const href = (
    eventType: string,
    subjectUuid = SUBJECT,
    lessonUuid: string | null = null,
) =>
    getOperationsInboxItemHref(
        { eventType, subjectUuid, lessonUuid, student: null },
        slug,
    );

// Every case leads to the work context that closes it;
// an unknown type does not guess a route.
describe('getOperationsInboxItemHref', () => {
    it('routes a missing documentation to the documentation centre', () => {
        assert.equal(
            href('LESSON_DOCUMENTATION_MISSING', SUBJECT, LESSON),
            '/szkoly/warszawa-autowera/lekcje/do-uzupelnienia',
        );
    });

    it("routes a missing signature to the documentation of the row's lesson", () => {
        assert.equal(
            href('LESSON_SIGNATURE_MISSING', SUBJECT, LESSON),
            `/szkoly/warszawa-autowera/lekcje/${LESSON}/dokumentacja`,
        );
        // An entry without a lesson still lands somewhere it can be completed.
        assert.equal(
            href('LESSON_SIGNATURE_MISSING'),
            '/szkoly/warszawa-autowera/lekcje/do-uzupelnienia',
        );
    });

    it('routes a pending correction to the documentation of its lesson', () => {
        assert.equal(
            href('LESSON_AMENDMENT_PENDING'),
            `/szkoly/warszawa-autowera/lekcje/${SUBJECT}/dokumentacja`,
        );
    });

    it('routes a lesson to confirm to that lesson on the settlement list', () => {
        assert.equal(
            href('LESSON_REQUIRES_SETTLEMENT'),
            `/szkoly/warszawa-autowera/lekcje/rozliczenia?jazda=${SUBJECT}#jazda-${SUBJECT}`,
        );
    });

    it('routes proposals, exams and vehicles to their tabs', () => {
        assert.equal(
            href('INSTRUCTOR_PROPOSAL_PENDING'),
            '/szkoly/warszawa-autowera/operacje/propozycje',
        );
        assert.equal(
            href('EXAM_UPCOMING'),
            '/szkoly/warszawa-autowera/kursanci/egzaminy',
        );
        assert.equal(
            href('VEHICLE_DOCUMENT_EXPIRING'),
            `/szkoly/warszawa-autowera/pojazdy?pojazd=${SUBJECT}`,
        );
    });

    it('routes the staff and student cases added in phase 5', () => {
        assert.equal(
            href('STAFF_CERTIFICATE_EXPIRING'),
            `/szkoly/warszawa-autowera/pracownicy/${SUBJECT}`,
        );
        assert.equal(
            href('STUDENT_WAITING_FOR_INSTRUCTOR'),
            '/szkoly/warszawa-autowera/kursanci/oczekujacy',
        );
        assert.equal(
            href('STUDENT_WITHOUT_FIRST_LESSON'),
            `/szkoly/warszawa-autowera/kursanci/${SUBJECT}/lekcje`,
        );
    });

    it('opens a paid service on the orders of its buyer and a join request on the waiting list', () => {
        assert.equal(
            getOperationsInboxItemHref(
                {
                    eventType: 'SERVICE_ORDER_AWAITING_FULFILLMENT',
                    subjectUuid: SUBJECT,
                    lessonUuid: null,
                    student: { uuid: SUBJECT, name: 'Ola Kupująca' },
                },
                slug,
            ),
            '/szkoly/warszawa-autowera/finanse/zamowienia?szukaj=Ola+Kupuj%C4%85ca',
        );
        assert.equal(
            href('STAFF_JOIN_REQUEST_PENDING'),
            '/szkoly/warszawa-autowera/pracownicy/oczekujacy',
        );
    });

    it('opens an overdue payment on the instalment schedule of its course', () => {
        assert.equal(
            href('PAYMENT_OVERDUE'),
            `/szkoly/warszawa-autowera/kursanci/${SUBJECT}/formalnosci#harmonogram-rat`,
        );
    });

    it('does not guess a route for an unknown type', () => {
        assert.equal(href('FUTURE_TYPE'), null);
    });
});
