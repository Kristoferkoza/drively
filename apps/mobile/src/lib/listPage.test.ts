import {
    LIST_PAGE_LIMIT,
    describeListTruncation,
    withListLimit,
} from '@/lib/listPage';

const LEARNERS = { one: 'kursanta', few: 'kursantów', many: 'kursantów' };

describe('withListLimit', () => {
    it('asks for a page the phone can actually use', () => {
        // Without this the backend applied its own default of ten, and ten of
        // ninety learners is what nobody could see past (L26-MOB-B02).
        expect(withListLimit('/api/v1/schools/memberships/abc/students/')).toBe(
            `/api/v1/schools/memberships/abc/students/?limit=${LIST_PAGE_LIMIT}`,
        );
    });

    it('keeps an existing query string intact', () => {
        expect(withListLimit('/api/v1/x/?status=ACTIVE')).toBe(
            `/api/v1/x/?status=ACTIVE&limit=${LIST_PAGE_LIMIT}`,
        );
    });

    it('never asks for more than the backend allows', () => {
        // get_limit_query_param caps the page at 100; a larger number here would
        // be silently clamped and the notice would then lie about the cut.
        expect(LIST_PAGE_LIMIT).toBeLessThanOrEqual(100);
    });
});

describe('describeListTruncation', () => {
    it('says nothing when the whole list is on screen', () => {
        // A blank line under a complete list reads as a spinner that never ends.
        expect(describeListTruncation(90, 90, LEARNERS)).toBeNull();
        expect(describeListTruncation(0, 0, LEARNERS)).toBeNull();
    });

    it('names both numbers when the list was cut', () => {
        expect(describeListTruncation(100, 340, LEARNERS)).toBe(
            'Widocznych 100 z 340 kursantów. Pozostałe znajdziesz w panelu szkoły.',
        );
    });

    it('agrees the noun with the Polish plural rule', () => {
        const people = { one: 'osoby', few: 'osoby', many: 'osób' };
        expect(describeListTruncation(1, 2, people)).toContain('2 osoby');
        expect(describeListTruncation(1, 5, people)).toContain('5 osób');
        // 22 takes the "few" form and 12 does not, which is the whole reason
        // this goes through plural() instead of a ternary.
        expect(describeListTruncation(1, 22, people)).toContain('22 osoby');
        expect(describeListTruncation(1, 12, people)).toContain('12 osób');
    });
});
