import type { SearchResult } from './api';
import { describeResult } from './resultSummary';

const result = (overrides: Partial<SearchResult> = {}): SearchResult =>
    ({
        uuid: 'school-1',
        name: 'OSK Testowa',
        slug: 'osk-testowa',
        city: 'Warszawa',
        citySlug: 'warszawa',
        address: 'ul. Testowa 1',
        imageUrl: '',
        logoUrl: '',
        rating: 4.6,
        reviewCount: 24,
        passRate: 72,
        passRateSampleSize: 40,
        categories: ['B'],
        courses: [
            {
                uuid: 'offer-1',
                category: 'B',
                basePrice: 420000,
                installmentsAvailable: true,
                isVerified: true,
                priceSource: 'PRICE_LIST',
                priceSourceLabel: 'Cennik',
                nextCourseStart: null,
                isComparable: true,
            },
        ],
        location: null,
        distanceKm: null,
        isRegistryVerified: true,
        nearestAvailability: null,
        ...overrides,
    }) as SearchResult;

describe('describeResult', () => {
    it('shows the cheapest price whose source the school stated', () => {
        const summary = describeResult(result());

        expect(summary.price).toContain('4200,00');
    });

    it('does not present a price nobody can vouch for', () => {
        // The web comparison refuses the same number for the same reason: an
        // unverifiable price next to a verified one reads as equivalent.
        const summary = describeResult(
            result({
                courses: [
                    {
                        uuid: 'offer-1',
                        category: 'B',
                        basePrice: 420000,
                        installmentsAvailable: false,
                        isVerified: false,
                        priceSource: '',
                        priceSourceLabel: '',
                        nextCourseStart: null,
                        isComparable: false,
                    },
                ],
            }),
        );

        expect(summary.price).toBe('Cena do potwierdzenia');
    });

    it('has no rating to show when nobody rated the school', () => {
        expect(describeResult(result({ reviewCount: 0 })).rating).toBeNull();
    });

    it('hides a pass rate computed from too few attempts', () => {
        // The threshold moved to the backend (L26-SEC-12): below it neither the
        // rate nor the sample is published, so what arrives here is null rather
        // than a small number this screen agrees not to print.
        expect(
            describeResult(result({ passRate: null, passRateSampleSize: null }))
                .passRate,
        ).toBeNull();
        expect(describeResult(result()).passRate).toContain('72%');
    });

    it('offers contact when the school publishes no slots', () => {
        expect(describeResult(result()).availability).toMatch(/uzgodnienia/);
    });

    it('names the nearest free slot when there is one', () => {
        const summary = describeResult(
            result({
                nearestAvailability: {
                    date: '2026-08-04',
                    startsAt: '16:00',
                    scheduleUpdatedAt: null,
                },
            }),
        );

        expect(summary.availability).toContain('16:00');
    });

    it('adds distance to the location only when there is a reference point', () => {
        expect(describeResult(result()).location).toBe('Warszawa');
        expect(describeResult(result({ distanceKm: 3 })).location).toContain(
            '3 km',
        );
    });
});
