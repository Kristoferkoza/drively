import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildOperationsInboxParams,
    getOperationsInboxPeopleLabels,
    getOperationsInboxWaitingLabel,
    parseOperationsInboxBucketFilter,
    parseOperationsInboxEventTypeFilter,
    parseOperationsInboxUrgentFilter,
} from '@/app/(dashboard)/szkoly/[slug]/operacje/lib/operations-inbox-params';

// A Polish URL ("termin", "priorytet") on one side of the boundary,
// the English API contract ("bucket", "urgent") on the other.
describe('buildOperationsInboxParams', () => {
    it('maps the filters onto the names the backend reads', () => {
        assert.deepEqual(
            buildOperationsInboxParams({
                bucket: 'OVERDUE',
                eventType: 'PAYMENT_OVERDUE',
                urgent: true,
                limit: 25,
                offset: 50,
            }),
            {
                bucket: 'OVERDUE',
                eventType: 'PAYMENT_OVERDUE',
                urgent: 'true',
                limit: 25,
                offset: 50,
            },
        );
    });

    it('omits the urgency filter when it is off', () => {
        const params = buildOperationsInboxParams({ urgent: false });

        assert.equal(params.urgent, undefined);
    });

    it('adds no parameter for an empty filter set', () => {
        assert.deepEqual(buildOperationsInboxParams({}), {
            bucket: undefined,
            eventType: undefined,
            urgent: undefined,
            limit: undefined,
            offset: undefined,
        });
    });
});

describe('parseOperationsInboxBucketFilter', () => {
    it('accepts known buckets regardless of case', () => {
        assert.equal(parseOperationsInboxBucketFilter('dzis'), undefined);
        assert.equal(parseOperationsInboxBucketFilter('today'), 'TODAY');
        assert.equal(parseOperationsInboxBucketFilter('OVERDUE'), 'OVERDUE');
        assert.equal(
            parseOperationsInboxBucketFilter('this_week'),
            'THIS_WEEK',
        );
    });

    it('rejects an unknown value instead of forwarding it to the API', () => {
        // The backend answers 400 for an unknown bucket, so a hand-broken
        // address would blow up the page instead of showing the full list.
        assert.equal(parseOperationsInboxBucketFilter('wczoraj'), undefined);
        assert.equal(parseOperationsInboxBucketFilter(''), undefined);
        assert.equal(parseOperationsInboxBucketFilter(null), undefined);
    });
});

describe('parseOperationsInboxUrgentFilter', () => {
    it('turns the filter on only for the URL value', () => {
        assert.equal(parseOperationsInboxUrgentFilter('pilne'), true);
        assert.equal(parseOperationsInboxUrgentFilter('wszystkie'), false);
        assert.equal(parseOperationsInboxUrgentFilter(undefined), false);
    });
});

describe('parseOperationsInboxEventTypeFilter', () => {
    it('accepts a kind the inbox produces regardless of case', () => {
        assert.equal(
            parseOperationsInboxEventTypeFilter('payment_overdue'),
            'PAYMENT_OVERDUE',
        );
    });

    it('rejects an unknown kind instead of forwarding it to the API', () => {
        assert.equal(
            parseOperationsInboxEventTypeFilter('platnosc'),
            undefined,
        );
        assert.equal(parseOperationsInboxEventTypeFilter(''), undefined);
        assert.equal(parseOperationsInboxEventTypeFilter(null), undefined);
    });
});

describe('getOperationsInboxWaitingLabel', () => {
    const now = new Date('2026-10-18T12:00:00Z');
    const waiting = (stateSince: Date | null) => ({
        eventType: 'STUDENT_WAITING_FOR_INSTRUCTOR',
        stateSince,
    });

    it('counts the days a student has waited since the course started', () => {
        assert.equal(
            getOperationsInboxWaitingLabel(
                waiting(new Date('2026-10-13T00:00:00Z')),
                now,
            ),
            'Czeka od 5 dni',
        );
        assert.equal(
            getOperationsInboxWaitingLabel(
                waiting(new Date('2026-10-17T00:00:00Z')),
                now,
            ),
            'Czeka od 1 dnia',
        );
        assert.equal(
            getOperationsInboxWaitingLabel(
                waiting(new Date('2026-10-18T00:00:00Z')),
                now,
            ),
            'Czeka od dzisiaj',
        );
    });

    it('leaves the deadline to every other row and to a course not started yet', () => {
        assert.equal(
            getOperationsInboxWaitingLabel(
                {
                    eventType: 'PAYMENT_OVERDUE',
                    stateSince: new Date('2026-10-13T00:00:00Z'),
                },
                now,
            ),
            null,
        );
        assert.equal(getOperationsInboxWaitingLabel(waiting(null), now), null);
        assert.equal(
            getOperationsInboxWaitingLabel(
                waiting(new Date('2026-10-20T00:00:00Z')),
                now,
            ),
            null,
        );
    });
});

describe('getOperationsInboxPeopleLabels', () => {
    const anna = { uuid: 'user-anna', name: 'Anna Nowak' };
    const row = {
        eventType: 'STUDENT_WITHOUT_FIRST_LESSON',
        student: { uuid: 'user-jan', name: 'Jan Kowalski' },
        instructor: anna,
        owner: { membershipUuid: anna.uuid, name: anna.name },
        vehicle: null,
    };

    it('names an instructor who is also the owner once', () => {
        assert.deepEqual(getOperationsInboxPeopleLabels(row), [
            'Kursant: Jan Kowalski',
            'Instruktor: Anna Nowak',
        ]);
    });

    it('names a different owner beside the instructor', () => {
        assert.deepEqual(
            getOperationsInboxPeopleLabels({
                ...row,
                owner: { membershipUuid: 'user-ewa', name: 'Ewa Lis' },
            }),
            [
                'Kursant: Jan Kowalski',
                'Instruktor: Anna Nowak',
                'Odpowiedzialny: Ewa Lis',
            ],
        );
    });

    it('calls the instructor a waiting student asked for the preferred one', () => {
        assert.deepEqual(
            getOperationsInboxPeopleLabels({
                ...row,
                eventType: 'STUDENT_WAITING_FOR_INSTRUCTOR',
                owner: null,
            }),
            ['Kursant: Jan Kowalski', 'Preferowany: Anna Nowak'],
        );
    });
});
