import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { type InboxItem } from './api';
import {
    ITEM_ROUTES,
    QUEUES,
    buildBucketFilterOptions,
    describeHiddenBucketsNotice,
    describeParties,
    filterByQueue,
    getItemHref,
    getQuickAction,
    groupByBucket,
} from './buckets';

const item = (overrides: Partial<InboxItem> = {}): InboxItem => ({
    id: 'event:1',
    eventType: 'LESSON_DOCUMENTATION_MISSING',
    bucket: 'TODAY',
    urgent: false,
    dueAt: null,
    title: 'Brakujący wpis do karty zajęć',
    subjectUuid: 'entry-1',
    enrollmentUuid: null,
    student: null,
    instructor: null,
    vehicle: null,
    ...overrides,
});

describe('groupByBucket', () => {
    it('orders buckets by trouble, not by date', () => {
        // An overdue item and a "later" one are two different amounts of
        // trouble; sorting by date alone would bury the first under the second.
        const groups = groupByBucket(
            [
                item({ id: 'a', bucket: 'LATER' }),
                item({ id: 'b', bucket: 'OVERDUE' }),
                item({ id: 'c', bucket: 'TODAY' }),
            ],
            [],
            'all',
        );

        expect(groups.map((group) => group.key)).toEqual([
            'OVERDUE',
            'TODAY',
            'LATER',
        ]);
    });

    it('drops empty buckets instead of showing them as collapsed sections', () => {
        // A visible but empty "Po terminie" heading reads as a section that
        // broke; its absence is the good news.
        const groups = groupByBucket([item({ bucket: 'TODAY' })], [], 'all');

        expect(groups).toHaveLength(1);
        expect(groups[0]?.label).toBe('Dziś');
    });

    it('says nothing about an inbox with nothing in it', () => {
        expect(groupByBucket([], [], 'all')).toEqual([]);
    });

    // The backend caps a page at 100 rows while a bucket can hold more.
    const overduePage = [
        item({ id: 'a', bucket: 'OVERDUE' }),
        item({
            id: 'b',
            bucket: 'OVERDUE',
            eventType: 'STUDENT_WAITING_FOR_INSTRUCTOR',
        }),
    ];

    it('heads a bucket with its whole total, not the rows on the page', () => {
        const [group] = groupByBucket(
            overduePage,
            [{ bucket: 'OVERDUE', count: 130 }],
            'all',
        );

        expect(group?.heading).toBe('Po terminie (130)');
    });

    it('says a kind filter counted only this page when the page is short', () => {
        const [group] = groupByBucket(
            overduePage,
            [{ bucket: 'OVERDUE', count: 130 }],
            'documents',
        );

        expect(group?.heading).toBe('Po terminie (co najmniej 1)');
    });

    it('gives an exact filtered count when the page holds the whole bucket', () => {
        const [group] = groupByBucket(
            overduePage,
            [{ bucket: 'OVERDUE', count: 2 }],
            'documents',
        );

        expect(group?.heading).toBe('Po terminie (1)');
    });
});

describe('buildBucketFilterOptions', () => {
    it('labels every real bucket with the school-wide count (QA-MOBILE-018)', () => {
        // The split observed on
        // the AUTOWERA seed: the number a manager needs is the one from
        // `counts.byBucket`, not how many of that bucket made the fetched page.
        const options = buildBucketFilterOptions([
            { bucket: 'OVERDUE', count: 340 },
            { bucket: 'TODAY', count: 14 },
            { bucket: 'THIS_WEEK', count: 7 },
            { bucket: 'LATER', count: 22 },
        ]);

        expect(options).toEqual([
            { key: 'OVERDUE', label: 'Po terminie', count: 340 },
            { key: 'TODAY', label: 'Dziś', count: 14 },
            { key: 'THIS_WEEK', label: 'W tym tygodniu', count: 7 },
            { key: 'LATER', label: 'Później', count: 22 },
        ]);
    });

    it('counts a bucket at zero rather than omitting it', () => {
        const options = buildBucketFilterOptions([
            { bucket: 'OVERDUE', count: 340 },
        ]);

        const today = options.find((option) => option.key === 'TODAY');
        expect(today?.count).toBe(0);
    });
});

describe('describeHiddenBucketsNotice', () => {
    it('says nothing when the fetched page already has everything', () => {
        expect(describeHiddenBucketsNotice(50, 50)).toBeNull();
        expect(describeHiddenBucketsNotice(0, 0)).toBeNull();
    });

    it('names both numbers and points at the bucket chips, not the web panel', () => {
        // The AUTOWERA seed: 100 of 383 items on the page.
        // 383 ends in 3 (outside 12-14), so it takes the "few" noun form,
        // same as "22 sprawy" below.
        expect(describeHiddenBucketsNotice(100, 383)).toBe(
            'Widocznych 100 z 383 sprawy. Wybierz termin powyżej, aby zobaczyć resztę.',
        );
    });

    it('agrees the noun with the Polish plural rule', () => {
        expect(describeHiddenBucketsNotice(1, 2)).toContain('2 sprawy');
        expect(describeHiddenBucketsNotice(1, 5)).toContain('5 spraw');
        // 22 takes the "few" form and 12 does not.
        expect(describeHiddenBucketsNotice(1, 22)).toContain('22 sprawy');
        expect(describeHiddenBucketsNotice(1, 12)).toContain('12 spraw');
    });
});

// The backend's provider registry, the only list of event types the inbox can send.
function backendInboxEventTypes(): string[] {
    const source = readFileSync(
        join(
            __dirname,
            '..',
            '..',
            '..',
            '..',
            'backend',
            'apps',
            'schools',
            'selectors',
            'operations_inbox.py',
        ),
        'utf8',
    );
    const registry = source.slice(source.indexOf('PROVIDERS = {'));
    const body = registry.slice(0, registry.indexOf('\n}\n'));
    return [...body.matchAll(/OperationsInboxEventType\.([A-Z_]+):/g)]
        .map((match) => match[1] as string)
        .sort();
}

describe('getItemHref', () => {
    it('names a route or a deliberate absence for every event type the backend sends', () => {
        const eventTypes = backendInboxEventTypes();

        // An empty list would make the comparison below pass for nothing.
        expect(eventTypes.length).toBeGreaterThan(0);
        expect(Object.keys(ITEM_ROUTES).sort()).toEqual(eventTypes);
    });

    it.each([
        [
            'STUDENT_WAITING_FOR_INSTRUCTOR',
            'course-1',
            null,
            '/szkola/kursant/course-1',
        ],
        [
            'STUDENT_WITHOUT_FIRST_LESSON',
            'course-1',
            null,
            '/szkola/kursant/course-1',
        ],
        [
            'STUDENT_MEDICAL_CERTIFICATE_EXPIRING',
            'course-1',
            'course-1',
            '/szkola/kursant/course-1',
        ],
        [
            'INSTRUCTOR_PROPOSAL_PENDING',
            'proposal-1',
            'course-1',
            '/szkola/kursant/course-1',
        ],
        [
            'LESSON_REQUIRES_SETTLEMENT',
            'lesson-1',
            null,
            '/szkola/jazda/lesson-1',
        ],
        [
            'LESSON_AMENDMENT_PENDING',
            'lesson-1',
            'course-1',
            '/szkola/dokumentacja/lesson-1',
        ],
        [
            'LESSON_DOCUMENTATION_MISSING',
            'entry-1',
            null,
            '/szkola/dokumentacja-zalegla',
        ],
        [
            'LESSON_SIGNATURE_MISSING',
            'entry-1',
            null,
            '/szkola/dokumentacja-zalegla',
        ],
        [
            'VEHICLE_DOCUMENT_EXPIRING',
            'vehicle-1',
            null,
            '/szkola/pojazdy/vehicle-1',
        ],
        [
            'STAFF_CERTIFICATE_EXPIRING',
            'user-1',
            null,
            '/szkola/pracownik/user-1',
        ],
    ])(
        'routes %s to the screen that holds the work',
        (eventType, subjectUuid, enrollmentUuid, href) => {
            expect(
                getItemHref(item({ eventType, subjectUuid, enrollmentUuid })),
            ).toBe(href);
        },
    );

    it('leaves an exam unlinked, since the app has no school exam screen', () => {
        expect(
            getItemHref(
                item({ eventType: 'EXAM_UPCOMING', subjectUuid: 'exam-1' }),
            ),
        ).toBeNull();
    });

    it('leaves an unknown event type unlinked rather than guessing a route', () => {
        // A row that goes nowhere beats a row that opens a blank screen.
        expect(getItemHref(item({ eventType: 'DOCUMENT_MISSING' }))).toBeNull();
        expect(getItemHref(item({ eventType: 'constructor' }))).toBeNull();
        expect(getItemHref(item({ subjectUuid: '' }))).toBeNull();
    });

    it('leaves a proposal without its enrolment unlinked', () => {
        expect(
            getItemHref(
                item({
                    eventType: 'INSTRUCTOR_PROPOSAL_PENDING',
                    enrollmentUuid: null,
                }),
            ),
        ).toBeNull();
    });
});

describe('describeParties', () => {
    it('joins only the names that are there', () => {
        expect(
            describeParties(
                item({
                    student: { uuid: 's', name: 'Lena Kursantka' },
                    instructor: { uuid: 'i', name: 'Adam Instruktor' },
                }),
            ),
        ).toBe('Lena Kursantka · Adam Instruktor');

        expect(
            describeParties(item({ student: { uuid: 's', name: 'Lena' } })),
        ).toBe('Lena');
        expect(describeParties(item())).toBe('');
    });

    it('names the vehicle a document-expiry row is about (QA-MOBILE-019)', () => {
        // A vehicle is not a person, so it has no student or instructor; two
        // vehicles due on the same date would otherwise be indistinguishable.
        expect(
            describeParties(
                item({
                    eventType: 'VEHICLE_DOCUMENT_EXPIRING',
                    vehicle: {
                        uuid: 'v-1',
                        brand: 'Skoda',
                        model: 'Fabia',
                        registrationNumber: 'WA12345',
                    },
                }),
            ),
        ).toBe('Skoda Fabia (WA12345)');
    });

    it('drops the parens when the vehicle has no registration number on file', () => {
        expect(
            describeParties(
                item({
                    eventType: 'VEHICLE_DOCUMENT_EXPIRING',
                    vehicle: {
                        uuid: 'v-1',
                        brand: 'Skoda',
                        model: 'Fabia',
                        registrationNumber: '',
                    },
                }),
            ),
        ).toBe('Skoda Fabia');
    });
});

describe('filterByQueue', () => {
    it('separates the kinds of work an office thinks in', () => {
        // Buckets answer "how late"; queues answer "what kind". A secretary
        // clearing paperwork does not want assignment items mixed in, however
        // overdue they are.
        const items = [
            item({ id: 'a', eventType: 'LESSON_AMENDMENT_PENDING' }),
            item({ id: 'b', eventType: 'STUDENT_WAITING_FOR_INSTRUCTOR' }),
            item({ id: 'c', eventType: 'LESSON_REQUIRES_SETTLEMENT' }),
        ];

        expect(filterByQueue(items, 'documents').map((i) => i.id)).toEqual([
            'a',
        ]);
        expect(filterByQueue(items, 'assignment').map((i) => i.id)).toEqual([
            'b',
        ]);
        expect(filterByQueue(items, 'lessons').map((i) => i.id)).toEqual(['c']);
        expect(filterByQueue(items, 'all')).toHaveLength(3);
    });

    it('shows everything for a key it does not know', () => {
        // A filter that silently empties the list reads as "no work", which is
        // the one thing this screen must not say falsely.
        const items = [item()];

        expect(filterByQueue(items, 'nonsense')).toHaveLength(1);
    });
});

describe('getQuickAction', () => {
    it('offers withdrawing a stale proposal, which the row fully describes', () => {
        expect(
            getQuickAction(
                item({
                    eventType: 'INSTRUCTOR_PROPOSAL_PENDING',
                    enrollmentUuid: 'course-1',
                }),
            ),
        ).toBe('cancel-proposal');
    });

    it('offers nothing when the item cannot be addressed', () => {
        // Every write here goes through the enrolment; without it the row can be
        // read but not acted on, and a button that 404s is worse than no button.
        expect(
            getQuickAction(
                item({
                    eventType: 'INSTRUCTOR_PROPOSAL_PENDING',
                    enrollmentUuid: null,
                }),
            ),
        ).toBeNull();
    });

    it('refuses to accept a document from a row nobody opened', () => {
        // That is a judgement about a file, not a quick action.
        expect(
            getQuickAction(
                item({
                    eventType: 'DOCUMENT_REVIEW_PENDING',
                    enrollmentUuid: 'course-1',
                }),
            ),
        ).toBeNull();
    });
});

describe('queue coverage', () => {
    // No named queue describes this work, so it is placed under "Inne" on purpose;
    // a type the registry adds tomorrow fails below until somebody places it too.
    const LEFT_TO_OTHER = [
        'PAYMENT_OVERDUE',
        'SERVICE_ORDER_AWAITING_FULFILLMENT',
        'STAFF_JOIN_REQUEST_PENDING',
    ];

    const namedQueues = QUEUES.filter(
        (queue) => queue.key !== 'all' && queue.key !== 'other',
    );

    it('puts every event type the backend sends in one named queue or under "Inne" on purpose', () => {
        const eventTypes = backendInboxEventTypes();
        // Keyed by type, so a failure names the one that has no home.
        const claims = Object.fromEntries(
            eventTypes.map((eventType) => [
                eventType,
                namedQueues.filter((queue) =>
                    queue.eventTypes.includes(eventType),
                ).length,
            ]),
        );

        expect(eventTypes.length).toBeGreaterThan(0);
        expect(claims).toEqual(
            Object.fromEntries(
                eventTypes.map((eventType) => [
                    eventType,
                    LEFT_TO_OTHER.includes(eventType) ? 0 : 1,
                ]),
            ),
        );
    });

    it('claims no event type the backend does not send', () => {
        const sent = backendInboxEventTypes();
        const claimed = namedQueues.flatMap((queue) => queue.eventTypes);

        expect(claimed.filter((type) => !sent.includes(type))).toEqual([]);
        expect(LEFT_TO_OTHER.filter((type) => !sent.includes(type))).toEqual(
            [],
        );
    });

    it('never claims one type in two queues', () => {
        const claimed = namedQueues.flatMap((queue) => queue.eventTypes);

        expect(new Set(claimed).size).toBe(claimed.length);
    });

    it('catches an unknown type under "Inne" rather than hiding it', () => {
        // A row no kind filter shows does not exist as far as the person
        // clearing the queue is concerned.
        const items = [
            item({ id: 'known', eventType: 'EXAM_UPCOMING' }),
            item({ id: 'new', eventType: 'SOMETHING_THE_BACKEND_ADDED' }),
        ];

        expect(filterByQueue(items, 'other').map((i) => i.id)).toEqual(['new']);
        expect(filterByQueue(items, 'exams').map((i) => i.id)).toEqual([
            'known',
        ]);
        expect(filterByQueue(items, 'all')).toHaveLength(2);
    });

    it('leaves "Inne" empty when every row has a home', () => {
        const items = [
            item({ eventType: 'EXAM_UPCOMING' }),
            item({ eventType: 'VEHICLE_DOCUMENT_EXPIRING' }),
        ];

        expect(filterByQueue(items, 'other')).toEqual([]);
    });
});
