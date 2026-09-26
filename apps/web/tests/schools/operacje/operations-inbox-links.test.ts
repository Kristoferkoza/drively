import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getOperationsInboxEventTypeLabel,
    getOperationsInboxItemHref,
} from '@/app/(dashboard)/szkoly/[slug]/operacje/lib/schemas';

const slug = 'warszawa-autowera';
const SUBJECT = '11111111-2222-3333-4444-555555555555';

const href = (eventType: string, subjectUuid = SUBJECT) =>
    getOperationsInboxItemHref({ eventType, subjectUuid }, slug);

// L26-OPS-01 s4: every case leads to the work context that closes it; an
// unknown type does not guess a route.
describe('getOperationsInboxItemHref', () => {
    it('routes documentation cases to the documentation centre', () => {
        for (const eventType of [
            'LESSON_DOCUMENTATION_MISSING',
            'LESSON_SIGNATURE_MISSING',
        ]) {
            assert.equal(
                href(eventType),
                '/szkoly/warszawa-autowera/lekcje/do-uzupelnienia',
            );
        }
    });

    it('routes a pending correction to the documentation of its lesson', () => {
        assert.equal(
            href('LESSON_AMENDMENT_PENDING'),
            `/szkoly/warszawa-autowera/lekcje/${SUBJECT}/dokumentacja`,
        );
        assert.equal(
            getOperationsInboxEventTypeLabel('LESSON_AMENDMENT_PENDING'),
            'Korekta wpisu do rozpatrzenia',
        );
    });

    it('routes settlements, proposals, exams and vehicles to their tabs', () => {
        assert.equal(
            href('LESSON_REQUIRES_SETTLEMENT'),
            '/szkoly/warszawa-autowera/lekcje/rozliczenia',
        );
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

    it('does not guess a route for an unknown type', () => {
        assert.equal(href('FUTURE_TYPE'), null);
    });
});

// A Polish inbox must never show a raw enum: a missing label used to fall
// through to the event type itself.
describe('getOperationsInboxEventTypeLabel', () => {
    it('names every event type the backend emits', () => {
        for (const eventType of [
            'LESSON_DOCUMENTATION_MISSING',
            'LESSON_SIGNATURE_MISSING',
            'INSTRUCTOR_PROPOSAL_PENDING',
            'LESSON_REQUIRES_SETTLEMENT',
            'EXAM_UPCOMING',
            'VEHICLE_DOCUMENT_EXPIRING',
            'STUDENT_WAITING_FOR_INSTRUCTOR',
            'STUDENT_WITHOUT_FIRST_LESSON',
            'STAFF_CERTIFICATE_EXPIRING',
        ]) {
            const label = getOperationsInboxEventTypeLabel(eventType);
            assert.notEqual(label, eventType);
            assert.ok(label.length > 0);
        }
    });

    it('names an unknown type generically instead of echoing it', () => {
        assert.equal(
            getOperationsInboxEventTypeLabel('FUTURE_TYPE'),
            'Sprawa operacyjna',
        );
    });
});
