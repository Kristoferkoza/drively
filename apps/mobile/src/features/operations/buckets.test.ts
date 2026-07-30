import { type InboxItem } from './api';
import {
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
    subjectType: 'lesson',
    subjectUuid: 'lesson-1',
    enrollmentUuid: null,
    student: null,
    instructor: null,
    ...overrides,
});

describe('groupByBucket', () => {
    it('orders buckets by trouble, not by date', () => {
        // An overdue item and a "later" one are two different amounts of
        // trouble; sorting by date alone would bury the first under the second.
        const groups = groupByBucket([
            item({ id: 'a', bucket: 'LATER' }),
            item({ id: 'b', bucket: 'OVERDUE' }),
            item({ id: 'c', bucket: 'TODAY' }),
        ]);

        expect(groups.map((group) => group.key)).toEqual([
            'OVERDUE',
            'TODAY',
            'LATER',
        ]);
    });

    it('drops empty buckets instead of showing them as collapsed sections', () => {
        // A visible but empty "Przeterminowane" heading reads as a section that
        // broke; its absence is the good news.
        const groups = groupByBucket([item({ bucket: 'TODAY' })]);

        expect(groups).toHaveLength(1);
        expect(groups[0].label).toBe('Dziś');
    });

    it('says nothing about an inbox with nothing in it', () => {
        expect(groupByBucket([])).toEqual([]);
    });
});

describe('getItemHref', () => {
    it('routes the subjects this build actually has screens for', () => {
        expect(getItemHref(item({ subjectType: 'lesson' }))).toBe(
            '/szkola/jazda/lesson-1',
        );
        expect(
            getItemHref(
                item({ subjectType: 'enrollment', subjectUuid: 'course-1' }),
            ),
        ).toBe('/szkola/kursant/course-1');
    });

    it('leaves an unknown subject unlinked rather than guessing a route', () => {
        // A row that goes nowhere beats a row that opens a blank screen.
        expect(getItemHref(item({ subjectType: 'payout' }))).toBeNull();
        expect(getItemHref(item({ subjectUuid: '' }))).toBeNull();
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
});

describe('filterByQueue', () => {
    it('separates the kinds of work an office thinks in', () => {
        // Buckets answer "how late"; queues answer "what kind". A secretary
        // clearing paperwork does not want assignment items mixed in, however
        // overdue they are.
        const items = [
            item({ id: 'a', eventType: 'DOCUMENT_REVIEW_PENDING' }),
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
