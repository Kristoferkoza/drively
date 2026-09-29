import { fetchSchoolSearch } from '@/features/discovery/api';
import { renderWithProviders, screen } from '@/test';

import SchoolSearchScreen from '../../app/(app)/(tabs)/wyszukiwarka';

/*
 * What a search result may claim about a school: the backend sends `passRate: null` when the
 * sample would describe one learner, and the row must not print that as "zdawalność 0%".
 */
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    router: { push: jest.fn() },
}));

jest.mock('@/features/discovery/api', () => ({
    ...jest.requireActual<object>('@/features/discovery/api'),
    fetchSchoolSearch: jest.fn(),
}));

const search = fetchSchoolSearch as jest.MockedFunction<
    typeof fetchSchoolSearch
>;

const payload = (value: unknown) => value as never;

const result = (overrides: Record<string, unknown>) => ({
    uuid: 's-1',
    name: 'OSK Kierunek',
    slug: 'osk-kierunek',
    city: 'Warszawa',
    citySlug: 'warszawa',
    address: 'Prosta 1',
    imageUrl: '',
    logoUrl: '',
    rating: 4.5,
    reviewCount: 12,
    passRate: 71,
    passRateSampleSize: 40,
    categories: ['B'],
    courses: [{ category: 'B', basePrice: 3200 }],
    nearestAvailability: null,
    ...overrides,
});

const respond = (overrides: Record<string, unknown>) =>
    search.mockResolvedValue(
        payload({
            items: [result(overrides)],
            totalCount: 1,
            locationWidened: false,
        }),
    );

beforeEach(() => jest.clearAllMocks());

describe('a search result states only what the payload supports', () => {
    it('prints the pass rate the backend sent', async () => {
        respond({});

        renderWithProviders(<SchoolSearchScreen />);

        expect(await screen.findByText(/zdawalność 71%/)).toBeTruthy();
    });

    it('says nothing about a pass rate the backend withheld', async () => {
        // Null is suppression, not zero.
        respond({ passRate: null, passRateSampleSize: null });

        renderWithProviders(<SchoolSearchScreen />);

        expect(await screen.findByText(/OSK Kierunek/)).toBeTruthy();
        expect(screen.queryByText(/zdawalność/)).toBeNull();
    });

    it('withholds the rating of a school nobody has reviewed', async () => {
        // An average of nothing is not an average, and "4,5" beside "(0)" is
        // the shape that makes a new school look worse than an unrated one.
        respond({ reviewCount: 0, rating: 0 });

        renderWithProviders(<SchoolSearchScreen />);

        expect(await screen.findByText(/OSK Kierunek/)).toBeTruthy();
        expect(screen.queryByText(/opinia|opinie|opinii/)).toBeNull();
    });

    it('says a school has no price rather than inventing one', async () => {
        // No course in the searched category means no quote, and the row is a
        // comparison: a missing price must not read as a cheap one.
        respond({ courses: [] });

        renderWithProviders(<SchoolSearchScreen />);

        expect(await screen.findByText('brak cennika')).toBeTruthy();
    });
});
