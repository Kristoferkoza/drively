import { type ReactNode } from 'react';

import {
    fetchSchoolFinances,
    type SchoolFinanceSummary,
} from '@/features/schoolFinances/api';
import { renderWithProviders, screen } from '@/test';

import SchoolFinancesScreen from '../../app/(app)/szkola/finanse';

// QA-MOBILE-023: this screen ran the finance summary's whole-zloty amounts
// through the payments module's minor-unit `formatAmount`, so a school's
// monthly revenue, all-time revenue and outstanding balance each rendered a
// hundred times smaller than the same field on the web panel.
jest.mock('expo-router', () => ({
    Link: ({ children }: { children: ReactNode }) => children,
    Stack: { Screen: () => null },
}));

jest.mock('@/features/memberships/SchoolGate', () => ({
    useSchoolAccess: () => ({
        activeSchool: { uuid: 'school-1' },
        schoolUuid: 'school-1',
        allowed: true,
        status: 'ready',
        refetch: jest.fn(),
    }),
    SchoolGate: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('@/features/schoolFinances/api', () => ({
    fetchSchoolFinances: jest.fn(),
}));

const mockedFetchSchoolFinances = fetchSchoolFinances as jest.MockedFunction<
    typeof fetchSchoolFinances
>;

const summary = (
    overrides: Partial<SchoolFinanceSummary> = {},
): SchoolFinanceSummary => ({
    monthlyRevenue: 71860,
    monthlySellerAmount: 60000,
    monthlyPlatformFeeAmount: 5000,
    totalRevenue: 417460,
    totalSellerAmount: 350000,
    outstandingAmount: 49000,
    paidCount: 86,
    overdueCount: 11,
    ...overrides,
});

describe('SchoolFinancesScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('shows the finance summary at its real zloty scale, not divided by 100', async () => {
        mockedFetchSchoolFinances.mockResolvedValue(summary());

        renderWithProviders(<SchoolFinancesScreen />);

        expect(await screen.findByText('71 860,00 zł')).toBeTruthy();
        expect(screen.getByText('417 460,00 zł')).toBeTruthy();
        expect(screen.getByText('49 000,00 zł')).toBeTruthy();
    });
});
