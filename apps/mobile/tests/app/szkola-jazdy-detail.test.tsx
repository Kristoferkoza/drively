import { fetchSchoolDetail, type SchoolDetail } from '@/features/discovery/api';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import PublicSchoolScreen from '../../app/(app)/szkola-jazdy/[uuid]';

// The public profile shows `basePrice` unconditionally, as the web profile does: the
// `priceSource` gate belongs to the comparator only (docs/features/public-school-search.md).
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

        expect(await screen.findByText('4 800 zł')).toBeTruthy();
        expect(screen.queryByText('Do potwierdzenia w szkole')).toBeNull();
    });

    // A deep link can make this route the stack's root with no back arrow, and a missing school
    // never loads, so the error state offers a way back into the app.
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
