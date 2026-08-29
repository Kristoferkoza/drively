import { type ReactNode } from 'react';

import { fetchSchoolSettings } from '@/features/schoolSettings/api';
import { fireEvent, renderWithProviders, screen } from '@/test';

import SchoolSettingsScreen from '../../app/(app)/szkola/ustawienia';

// The form is the third character the redesign has to survive, after a detail
// screen and a feed. What must not be lost: every field keeps a visible label,
// a field the backend refuses stays non-editable rather than falsely typeable,
// and the save confirmation is announced.
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    router: { push: jest.fn() },
}));

jest.mock('@/features/schoolSettings/api', () => ({
    fetchSchoolSettings: jest.fn(),
    updateSchoolSettings: jest.fn(),
}));

let mockCanManage = true;
jest.mock('@/features/memberships/SchoolGate', () => ({
    SchoolGate: ({ children }: { children: ReactNode }) => <>{children}</>,
    useSchoolAccess: (capability: string) => ({
        allowed: capability === 'settings:manage' ? mockCanManage : true,
        schoolUuid: 'school-1',
    }),
}));

const mockedFetch = fetchSchoolSettings as jest.MockedFunction<
    typeof fetchSchoolSettings
>;

const settings = () =>
    ({
        data: {
            name: 'OSK Fenix',
            street: 'Prosta 51',
            postalCode: '00-838',
            city: 'Warszawa',
            phone: '+48 500 100 200',
            email: 'kontakt@fenix.pl',
            website: 'fenix.pl',
            openingHours: 'pn-pt 9:00-18:00',
            description: 'Szkoła w centrum',
        },
        organization: {
            activeStudentsCount: 42,
            activeStaffCount: 6,
            activeVehiclesCount: 4,
            activeCourseOffersCount: 3,
            isRegistryVerified: true,
            registryNumber: '00123',
            registryAuthority: 'Prezydent m.st. Warszawy',
        },
        preferences: { cancellationPolicyHours: 24 },
    }) as unknown as Awaited<ReturnType<typeof fetchSchoolSettings>>;

beforeEach(() => {
    mockCanManage = true;
    mockedFetch.mockResolvedValue(settings());
});

describe('school settings form', () => {
    it('puts the school on the header and keeps every field labelled', async () => {
        renderWithProviders(<SchoolSettingsScreen />);

        expect(await screen.findByText('OSK Fenix')).toBeTruthy();
        for (const label of [
            'Telefon',
            'E-mail',
            'Strona',
            'Godziny otwarcia',
            'Opis szkoły',
        ]) {
            expect(screen.getByText(label)).toBeTruthy();
        }
    });

    it('leads with the school itself, and shows no plate', async () => {
        // The plate carries a letter that means something: a licence category,
        // or the trade's own "L". The first letter of a school's name means
        // nothing, so this screen deliberately has none (owner, 2026-08-29).
        renderWithProviders(<SchoolSettingsScreen />);

        await screen.findByText('OSK Fenix');
        expect(screen.getByText('Prosta 51, 00-838, Warszawa')).toBeTruthy();
        expect(
            screen.queryByTestId('screen-header-plate', {
                includeHiddenElements: true,
            }),
        ).toBeNull();
    });

    it('keeps the typed value in its field', async () => {
        renderWithProviders(<SchoolSettingsScreen />);

        const phone = await screen.findByDisplayValue('+48 500 100 200');
        fireEvent.changeText(phone, '+48 600 700 800');

        expect(screen.getByDisplayValue('+48 600 700 800')).toBeTruthy();
    });

    it('offers no save button without the manage capability', async () => {
        // A hidden control is not authorization, but offering an action the
        // backend will refuse is its own defect.
        mockCanManage = false;
        renderWithProviders(<SchoolSettingsScreen />);

        await screen.findByText('OSK Fenix');
        expect(screen.queryByText('Zapisz kontakt')).toBeNull();
    });

    it('still shows the facts the school does not get to set', async () => {
        renderWithProviders(<SchoolSettingsScreen />);

        expect(await screen.findByText('Numer w rejestrze')).toBeTruthy();
        expect(screen.getByText('24 h przed')).toBeTruthy();
    });
});
