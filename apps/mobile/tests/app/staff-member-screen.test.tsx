import { type ReactNode } from 'react';

import { fetchStaffMember } from '@/features/staff/api';
import { renderWithProviders, screen } from '@/test';

import StaffMemberScreen from '../../app/(app)/szkola/pracownik/[uuid]';

// The "Tablica" header over row groups: the person leads,
// and an expired document says so in words, not only in red.
jest.mock('expo-router', () => ({
    useLocalSearchParams: () => ({ uuid: 'staff-1' }),
    Stack: { Screen: () => null },
    router: { push: jest.fn() },
}));

jest.mock('@/features/staff/api', () => ({ fetchStaffMember: jest.fn() }));
jest.mock('@/features/account/api', () => ({
    fetchMe: jest.fn().mockResolvedValue({ uuid: 'me-1' }),
}));
// The gate has its own tests; this one is about presentation.
jest.mock('@/features/memberships/SchoolGate', () => ({
    SchoolGate: ({ children }: { children: ReactNode }) => <>{children}</>,
    useSchoolAccess: () => ({ allowed: true, schoolUuid: 'school-1' }),
}));

const mockedFetch = fetchStaffMember as jest.MockedFunction<
    typeof fetchStaffMember
>;

// Only the fields this screen reads. If the API gains a required one, tighten
// the fixture rather than widening the cast.
const member = (overrides: Record<string, unknown> = {}) =>
    ({
        uuid: 'staff-1',
        firstName: 'Robert',
        lastName: 'Cennik',
        email: 'office-pricing@drively.com',
        phoneNumber: '+48 501 630 640',
        membershipStatus: 'active',
        dataScope: 'own',
        branchUuids: [],
        // Read by the access panel this screen renders. The cast below hides a
        // missing field until it is dereferenced, and without this the panel
        // threw on first render and the screen never settled.
        permissions: {},
        joinDate: '2026-08-27',
        categories: ['B', 'B+E'],
        medicalExamValidUntil: '2027-03-12',
        psychologicalExamValidUntil: '2026-11-04',
        instructorLicenceValidUntil: '2026-06-21',
        ...overrides,
    }) as unknown as Awaited<ReturnType<typeof fetchStaffMember>>;

describe('staff member screen', () => {
    it('names a suspended membership in the header as the web panel does', async () => {
        mockedFetch.mockResolvedValue(
            member({ membershipStatus: 'suspended' }),
        );

        renderWithProviders(<StaffMemberScreen />);

        expect(await screen.findByText('Zawieszony')).toBeTruthy();
        expect(screen.queryByText('Nieaktywny')).toBeNull();
    });

    it('leads with the person and names expired paperwork in words', async () => {
        mockedFetch.mockResolvedValue(member());

        renderWithProviders(<StaffMemberScreen />);

        expect(await screen.findByText('Robert Cennik')).toBeTruthy();
        // DESIGN.md §5: colour never carries a status on its own.
        expect(screen.getByText('po terminie')).toBeTruthy();
    });

    it('does not label valid paperwork as expired', async () => {
        mockedFetch.mockResolvedValue(
            member({ instructorLicenceValidUntil: '2027-06-21' }),
        );

        renderWithProviders(<StaffMemberScreen />);

        expect(await screen.findByText('Robert Cennik')).toBeTruthy();
        expect(screen.queryByText('po terminie')).toBeNull();
    });

    it('still shows how to reach the person', async () => {
        mockedFetch.mockResolvedValue(member());

        renderWithProviders(<StaffMemberScreen />);

        expect(
            await screen.findByText('office-pricing@drively.com'),
        ).toBeTruthy();
        expect(screen.getByText('+48 501 630 640')).toBeTruthy();
    });
});
