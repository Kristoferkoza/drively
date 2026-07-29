import { type InboxItem } from './api';
import { describeParties, getItemHref, groupByBucket } from './buckets';

const item = (overrides: Partial<InboxItem> = {}): InboxItem => ({
    id: 'event:1',
    eventType: 'LESSON_DOCUMENTATION_MISSING',
    bucket: 'TODAY',
    urgent: false,
    dueAt: null,
    title: 'Brakujący wpis do karty zajęć',
    subjectType: 'lesson',
    subjectUuid: 'lesson-1',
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
