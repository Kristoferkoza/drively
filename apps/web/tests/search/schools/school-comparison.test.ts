import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildComparison,
    comparisonIsInformative,
    type ComparedSchool,
} from '@/components/school-search/results/comparison';
import type { Course, DrivingSchool } from '@/components/school-search/schemas';

const course = (overrides: Partial<Course> = {}): Course => ({
    uuid: '11111111-1111-1111-1111-111111111111',
    category: 'B',
    basePrice: 4200,
    theoryHours: 30,
    practiceHours: 30,
    installmentsAvailable: true,
    variants: [],
    isVerified: true,
    verifiedAt: '2026-07-30T10:00:00Z',
    priceSource: 'PRICE_LIST',
    priceSourceLabel: 'Cennik',
    nextCourseStart: '2026-09-01',
    scope: [
        { item: 'INTERNAL_EXAM', isIncluded: true, note: '' },
        { item: 'STATE_EXAM_FEE', isIncluded: false, note: '' },
    ],
    isComparable: true,
    seatsLeft: null,
    ...overrides,
});

const school = (overrides: Partial<DrivingSchool> = {}): DrivingSchool => ({
    uuid: '22222222-2222-2222-2222-222222222222',
    name: 'OSK Testowa',
    slug: 'osk-testowa',
    citySlug: 'warszawa',
    imageUrl: '',
    logoUrl: '',
    rating: 4.6,
    passRate: 72,
    address: 'ul. Testowa 1',
    city: 'Warszawa',
    categories: ['B'],
    courses: [],
    location: null,
    distanceKm: 3,
    isRegistryVerified: true,
    reviewCount: 24,
    passRateSampleSize: 40,
    nearestAvailability: null,
    ...overrides,
});

const entry = (
    schoolOverrides: Partial<DrivingSchool> = {},
    courseOverrides: Partial<Course> | null = {},
): ComparedSchool => ({
    school: school(schoolOverrides),
    course: courseOverrides === null ? null : course(courseOverrides),
});

const cellFor = (key: string, entries: ComparedSchool[], index = 0) =>
    buildComparison(entries)
        .find((row) => row.key === key)!
        .cells.at(index)!;

describe('buildComparison', () => {
    it('compares the fields the spec lists when the data is there', () => {
        const rows = buildComparison([entry(), entry()]);

        assert.deepEqual(
            rows.map((row) => row.key),
            [
                'price',
                'theory',
                'practice',
                'instalments',
                'scope',
                'passRate',
                'rating',
                'availability',
                'distance',
                'verification',
            ],
        );
        assert.equal(rows[0].cells.length, 2);
    });

    it('refuses to show a price whose source nobody stated', () => {
        const cell = cellFor('price', [entry({}, { priceSource: '' })]);

        assert.equal(cell.kind, 'missing');
        assert.match(cell.text, /źródła/);
    });

    it('treats an undescribed scope as a gap, not as "nothing included"', () => {
        // Silence is not "nie": an item the school did not answer has no row at
        // all, so an empty list means undescribed, not excluded.
        const cell = cellFor('scope', [entry({}, { scope: [] })]);

        assert.equal(cell.kind, 'missing');
        assert.match(cell.text, /nie opisała/);
    });

    it('counts only the included items when the scope is described', () => {
        const cell = cellFor('scope', [entry()]);

        assert.equal(cell.kind, 'value');
        assert.match(cell.text, /1 z 2/);
    });

    it('hides a pass rate computed from too few attempts', () => {
        // 100% from two attempts and 78% from ninety are not the same claim.
        // The threshold moved to the backend (L26-SEC-12), which sends null for
        // both fields rather than a number this component agrees not to print:
        // the count identifies a learner as surely as the percentage does.
        const cell = cellFor('passRate', [
            entry({ passRate: null, passRateSampleSize: null }),
        ]);

        assert.equal(cell.kind, 'missing');
        assert.match(cell.text, /Za mało/);
    });

    it('shows the pass rate with its sample once there is one', () => {
        const cell = cellFor('passRate', [entry()]);

        assert.equal(cell.kind, 'value');
        assert.match(cell.text, /40 podejść/);
    });

    it('reads the same whether there are no results or too few', () => {
        // Telling the two apart would put the count back: a school whose rate is
        // hidden under a different sentence than an empty one has between one
        // and four attempts, which is the fact being withheld (L26-SEC-12).
        const none = cellFor('passRate', [
            entry({ passRate: null, passRateSampleSize: null }),
        ]);
        const tooFew = cellFor('passRate', [
            entry({ passRate: null, passRateSampleSize: null }),
        ]);

        assert.equal(none.kind, 'missing');
        assert.equal(none.text, tooFew.text);
        assert.match(none.text, /Za mało wyników/);
    });

    it('does not present a rating nobody gave', () => {
        const cell = cellFor('rating', [entry({ reviewCount: 0 })]);

        assert.equal(cell.kind, 'missing');
    });

    it('carries distance as one field among many', () => {
        const withPoint = cellFor('distance', [entry()]);
        const withoutPoint = cellFor('distance', [entry({ distanceKm: null })]);

        assert.equal(withPoint.kind, 'value');
        assert.equal(withoutPoint.kind, 'missing');
    });

    it('names a school with no offer in the category instead of blanking it', () => {
        const cell = cellFor('price', [entry({}, null)]);

        assert.equal(cell.kind, 'missing');
        assert.match(cell.text, /Brak oferty/);
    });
});

describe('comparisonIsInformative', () => {
    it('needs at least two schools', () => {
        assert.equal(comparisonIsInformative([entry()]), false);
        assert.equal(comparisonIsInformative([entry(), entry()]), true);
    });

    it('rejects a set where nothing is comparable', () => {
        // Ten "brak danych" rows side by side suggest the schools are alike.
        // The truth is that we know nothing about either.
        const uncomparable = entry({}, { isComparable: false });

        assert.equal(
            comparisonIsInformative([uncomparable, uncomparable]),
            false,
        );
    });
});
