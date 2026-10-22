import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    OPERATIONS_INBOX_EVENT_TYPES,
    getOperationsInboxEvent,
} from '@/app/(dashboard)/szkoly/[slug]/operacje/lib/operations-inbox-events';

const slug = 'warszawa-autowera';
const SUBJECT = '11111111-2222-3333-4444-555555555555';

const LESSON = '66666666-7777-8888-9999-000000000000';

const href = (
    eventType: string,
    subjectUuid = SUBJECT,
    lessonUuid: string | null = null,
) =>
    getOperationsInboxEvent(eventType).href?.(
        { subjectUuid, lessonUuid, student: null },
        slug,
    ) ?? null;

// Path literal against the runner cwd (`apps/web`).
const providersPy = readFileSync(
    '../backend/apps/schools/selectors/operations_inbox.py',
    'utf8',
);
// The registry ends at the first unindented closing brace.
const [providers = ''] = providersPy
    .slice(providersPy.indexOf('PROVIDERS = {'))
    .split('\n}\n');
const backendEventTypes = [
    ...providers.matchAll(/OperationsInboxEventType\.([A-Z_]+):/g),
].map((match) => match[1] ?? '');

// Every case leads to the work context that closes it;
// an unknown type does not guess a route.
describe('operations inbox events', () => {
    it('describes every kind the backend produces', () => {
        assert.ok(backendEventTypes.length >= 14, backendEventTypes.join(', '));
        assert.deepEqual(
            [...OPERATIONS_INBOX_EVENT_TYPES].sort(),
            [...backendEventTypes].sort(),
        );
    });

    for (const eventType of OPERATIONS_INBOX_EVENT_TYPES) {
        it(`gives ${eventType} a named call to action`, () => {
            const event = getOperationsInboxEvent(eventType);
            assert.notEqual(event.actionLabel, 'Zajmij się sprawą');
            assert.ok(
                Boolean(event.href) !== Boolean(event.quickAction),
                'either a link or a quick action, never both or neither',
            );
        });
    }

    it('acts on a waiting student and a missing first lesson in the row', () => {
        assert.equal(
            getOperationsInboxEvent('STUDENT_WAITING_FOR_INSTRUCTOR')
                .quickAction,
            'assign',
        );
        assert.equal(
            getOperationsInboxEvent('STUDENT_WITHOUT_FIRST_LESSON').quickAction,
            'plan-first-lesson',
        );
    });

    it('names the preferred instructor only on a waiting student', () => {
        assert.equal(
            getOperationsInboxEvent('STUDENT_WAITING_FOR_INSTRUCTOR')
                .instructorLabel,
            'Preferowany',
        );
        assert.equal(
            getOperationsInboxEvent('PAYMENT_OVERDUE').instructorLabel,
            undefined,
        );
    });

    it('does not guess a link or a label for an unknown type', () => {
        assert.equal(href('FUTURE_TYPE'), null);
        assert.equal(
            getOperationsInboxEvent('FUTURE_TYPE').actionLabel,
            'Zajmij się sprawą',
        );
    });
});

describe('operations inbox links', () => {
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

    it('routes an expiring staff certificate to the staff member', () => {
        assert.equal(
            href('STAFF_CERTIFICATE_EXPIRING'),
            `/szkoly/warszawa-autowera/pracownicy/${SUBJECT}`,
        );
    });

    it('opens a paid service on the orders of its buyer and a join request on the waiting list', () => {
        assert.equal(
            getOperationsInboxEvent(
                'SERVICE_ORDER_AWAITING_FULFILLMENT',
            ).href?.(
                {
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
});
