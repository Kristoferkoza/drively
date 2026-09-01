import { fetchSchoolDetail, type SchoolDetail } from '@/features/discovery/api';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import PublicSchoolScreen from '../../app/(app)/szkola-jazdy/[uuid]';

// QA-MOBILE-022: this screen hid `basePrice` behind an empty `priceSource`,
// a gate documented (docs/features/public-school-search.md, "Porownanie
// szkol") for the three-school comparator only. The public profile is not
// that view, so it must show the price the same way the web profile does:
// unconditionally.
const mockRouterReplace = jest.fn();
jest.mock('expo-router', () => ({
    useLocalSearchParams: () => ({ uuid: 'school-1' }),
    Stack: { Screen: () => null },
    router: { replace: (...args: unknown[]) => mockRouterReplace(...args) },
}));

jest.mock('@/features/discovery/api', () => ({
    fetchSchoolDetail: jest.fn(),
}));

const mockedFetchSchoolDetail = fetchSchoolDetail as jest.MockedFunction<
    typeof fetchSchoolDetail
>;

const school = (overrides: Partial<SchoolDetail> = {}): SchoolDetail =>
    ({
        uuid: 'school-1',
        name: 'OSK Testowa',
        city: 'Warszawa',
        address: '',
        description: '',
        imageUrl: '',
        logoUrl: '',
        rating: 4.5,
        reviewCount: 0,
        passRate: null,
        categories: ['B'],
        courses: [
            {
                uuid: 'offer-1',
                category: 'B',
                basePrice: 4800,
                practiceHours: 30,
                installmentsAvailable: false,
                isVerified: false,
                priceSource: '',
                priceSourceLabel: '',
                nextCourseStart: null,
                isComparable: false,
            },
        ],
        reviews: [],
        isRegistryVerified: false,
        location: null,
        ...overrides,
    }) as SchoolDetail;

describe('PublicSchoolScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('shows an offer price even when the school has not stated its source', async () => {
        mockedFetchSchoolDetail.mockResolvedValue(school());

        renderWithProviders(<PublicSchoolScreen />);

        expect(await screen.findByText('4 800,00 zł')).toBeTruthy();
        expect(screen.queryByText('Do potwierdzenia w szkole')).toBeNull();
    });

    // QA-MOBILE-029: this route is reachable as a deep link (ad, saved link,
    // notification) and can therefore be the root of the navigation stack,
    // with no back arrow. A school that genuinely does not exist means
    // "Spróbuj ponownie" never succeeds, so the error state must offer a way
    // back into the app instead of leaving the system back button as the
    // only exit.
    it('offers a way back to the search screen when the school fails to load', async () => {
        mockedFetchSchoolDetail.mockRejectedValue(new Error('404'));

        renderWithProviders(<PublicSchoolScreen />);

        const backToSearch = await screen.findByText('Wróć do wyszukiwarki');
        fireEvent.press(backToSearch);

        await waitFor(() => {
            expect(mockRouterReplace).toHaveBeenCalledWith('/wyszukiwarka');
        });
    });
});
