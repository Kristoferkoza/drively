import { type ReactNode } from 'react';

import { fetchSchoolVehicle, type Vehicle } from '@/features/vehicles/api';
import { renderWithProviders, screen } from '@/test';

import VehicleDetailScreen from '../../app/(app)/szkola/pojazdy/[uuid]';

/**
 * An optional autocasco date does not silence the warning about the mandatory papers, the
 * category stays reachable by a screen reader, and the edit form stays behind vehicles:manage.
 */
let mockCapabilities: string[] = ['vehicles:view'];

jest.mock('expo-router', () => ({
    useLocalSearchParams: () => ({ uuid: 'vehicle-1' }),
    Stack: { Screen: () => null },
}));

// The gate has its own suite; this one is about what the screen renders once
// the gate has said yes, and about which of the two capabilities it asks for.
jest.mock('@/features/memberships/SchoolGate', () => ({
    SchoolGate: ({ children }: { children: ReactNode }) => <>{children}</>,
    useSchoolAccess: (capability: string) => ({
        activeSchool: { uuid: 'school-1' },
        schoolUuid: 'school-1',
        allowed: mockCapabilities.includes(capability),
        status: 'ready',
        refetch: jest.fn(),
    }),
}));

// VehicleEditForm imports its save call from this same module, so both are
// stubbed together.
jest.mock('@/features/vehicles/api', () => ({
    fetchSchoolVehicle: jest.fn(),
    updateSchoolVehicle: jest.fn(),
}));

const mockedFetchSchoolVehicle = fetchSchoolVehicle as jest.MockedFunction<
    typeof fetchSchoolVehicle
>;

const vehicle = (overrides: Partial<Vehicle> = {}): Vehicle => ({
    uuid: 'vehicle-1',
    brand: 'Toyota',
    model: 'Yaris',
    year: 2022,
    registrationNumber: 'WA 12345',
    licenseCategory: 'C+E',
    licenseCategoryName: 'C+E',
    transmission: 'MANUAL',
    status: 'ACTIVE',
    inspectionValidUntil: '2099-12-31',
    insuranceValidUntil: '2099-12-31',
    autocascoValidUntil: null,
    serviceNotes: '',
    isActive: true,
    updatedAt: '2026-10-20T09:15:00.123456+02:00',
    scheduledLessonsCount: 3,
    completedLessonsCount: 12,
    ...overrides,
});

describe('VehicleDetailScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockCapabilities = ['vehicles:view'];
    });

    it('warns that the mandatory papers are missing when only autocasco has a date', async () => {
        mockedFetchSchoolVehicle.mockResolvedValue(
            vehicle({
                inspectionValidUntil: null,
                insuranceValidUntil: null,
                autocascoValidUntil: '2099-01-01',
            }),
        );

        renderWithProviders(<VehicleDetailScreen />);

        expect(await screen.findByText('Brak terminów')).toBeTruthy();
        expect(screen.getByText(/Nikt nie wpisał daty przeglądu/)).toBeTruthy();
    });

    it('shows no card at all for a car whose papers are in order', async () => {
        mockedFetchSchoolVehicle.mockResolvedValue(vehicle());

        renderWithProviders(<VehicleDetailScreen />);

        expect(await screen.findByText('Kategoria')).toBeTruthy();
        expect(screen.queryByText('Brak terminów')).toBeNull();
        expect(screen.queryByText('Termin minął')).toBeNull();
        expect(screen.queryByText('wygasł')).toBeNull();
    });

    it('marks only the lapsed paper as expired in the validity group', async () => {
        mockedFetchSchoolVehicle.mockResolvedValue(
            vehicle({ inspectionValidUntil: '2020-01-01' }),
        );

        renderWithProviders(<VehicleDetailScreen />);

        expect(await screen.findByText('01.01.2020')).toBeTruthy();
        expect(screen.getAllByText('wygasł')).toHaveLength(1);
    });

    it('keeps the licence category readable when the plate is the only other place it appears', async () => {
        mockedFetchSchoolVehicle.mockResolvedValue(vehicle());

        renderWithProviders(<VehicleDetailScreen />);

        // ScreenHeader hides the plate from assistive tech, and RNTL skips
        // hidden subtrees by default, so this match is the labelled row and
        // nothing else.
        expect(await screen.findByText('C+E')).toBeTruthy();
        expect(screen.getByText('Manualna')).toBeTruthy();
    });

    it('hides the edit form from a member who may only view the fleet', async () => {
        mockedFetchSchoolVehicle.mockResolvedValue(vehicle());

        renderWithProviders(<VehicleDetailScreen />);

        expect(await screen.findByText('Kategoria')).toBeTruthy();
        expect(screen.queryByText('Zapisz zmiany')).toBeNull();
    });

    it('offers the edit form to a member with vehicles:manage', async () => {
        mockCapabilities = ['vehicles:view', 'vehicles:manage'];
        mockedFetchSchoolVehicle.mockResolvedValue(vehicle());

        renderWithProviders(<VehicleDetailScreen />);

        expect(await screen.findByText('Zapisz zmiany')).toBeTruthy();
    });
});
