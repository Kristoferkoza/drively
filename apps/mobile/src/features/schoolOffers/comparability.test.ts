import { BRAND_NAME } from '@/lib/brand';

import { type SchoolOffer } from './api';
import { missingForComparison, offerAvailability } from './comparability';

const offer = (overrides: Partial<SchoolOffer> = {}): SchoolOffer => ({
    uuid: 'o-1',
    name: 'Kurs B',
    category: 'B',
    categoryName: 'Kategoria B',
    basePrice: 3200,
    theoryHours: 30,
    practiceHours: 30,
    installmentsAvailable: true,
    isActive: true,
    acceptsEnrollments: true,
    priceSource: 'PRICE_LIST',
    priceSourceLabel: 'Cennik szkoły',
    nextCourseStart: '2026-09-01',
    verifiedAt: '2026-07-20T10:00:00Z',
    verifiedByName: 'Anna Nowak',
    isVerified: true,
    isComparable: true,
    scopeItems: [
        {
            uuid: 's-1',
            item: 'INTERNAL_EXAM',
            itemLabel: 'Egzamin wewnętrzny',
            isIncluded: true,
            note: '',
        },
    ],
    ...overrides,
});

describe('missingForComparison', () => {
    it('returns nothing for a comparable offer', () => {
        expect(missingForComparison(offer())).toEqual([]);
    });

    it('names every gap at once, school-supplied first', () => {
        expect(
            missingForComparison(
                offer({
                    isComparable: false,
                    isVerified: false,
                    priceSource: '',
                    scopeItems: [],
                }),
            ),
        ).toEqual([
            'skąd pochodzi cena',
            'co obejmuje cena',
            `weryfikacja ${BRAND_NAME}`,
        ]);
    });

    it('names only verification when the school did its part', () => {
        expect(
            missingForComparison(
                offer({ isComparable: false, isVerified: false }),
            ),
        ).toEqual([`weryfikacja ${BRAND_NAME}`]);
    });

    it('trusts the backend decision over the local fields', () => {
        // isComparable is the answer, not a hint: an offer the backend accepts
        // gets no complaint even if a field here looks thin.
        expect(
            missingForComparison(
                offer({ isComparable: true, priceSource: '' }),
            ),
        ).toEqual([]);
    });
});

describe('offerAvailability', () => {
    it('reads an active offer taking enrolments as active', () => {
        expect(offerAvailability(offer()).label).toBe('Aktywna');
    });

    it('separates a paused offer from a hidden one', () => {
        expect(offerAvailability(offer({ acceptsEnrollments: false }))).toEqual(
            {
                label: 'Bez zapisów',
                variant: 'warning',
            },
        );
    });

    it('lets inactive win over not accepting', () => {
        expect(
            offerAvailability(
                offer({ isActive: false, acceptsEnrollments: false }),
            ).label,
        ).toBe('Nieaktywna');
    });
});
