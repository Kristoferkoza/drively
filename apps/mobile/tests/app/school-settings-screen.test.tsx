import { type ReactNode } from 'react';

import {
    fetchSchoolSettings,
    updateSchoolSettings,
} from '@/features/schoolSettings/api';
import { ApiError } from '@/lib/api/client';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import SchoolSettingsScreen from '../../app/(app)/szkola/ustawienia';

// Every field keeps a visible label, a field the backend refuses stays non-editable,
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
            website: 'https://fenix.pl',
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
        updatedAt: '2026-10-20T09:15:00.123456+02:00',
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
        // nothing, so this screen deliberately has none.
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

    it('marks an invalid e-mail on its field and sends nothing', async () => {
        renderWithProviders(<SchoolSettingsScreen />);

        const email = await screen.findByDisplayValue('kontakt@fenix.pl');
        fireEvent.changeText(email, 'kontakt-fenix.pl');
        fireEvent.press(screen.getByText('Zapisz kontakt'));

        expect(
            await screen.findByText('Podaj poprawny adres e-mail.'),
        ).toBeTruthy();
        expect(updateSchoolSettings).not.toHaveBeenCalled();
    });

    it('puts a field the backend refused under that field', async () => {
        jest.mocked(updateSchoolSettings).mockRejectedValue(
            new ApiError(400, 'Bad Request', {
                data: {
                    phone: [
                        'Upewnij się, że to pole ma nie więcej niż 32 znaki.',
                    ],
                    website: ['Wprowadź poprawny adres URL.'],
                },
                codes: { data: { phone: ['max_length'] } },
            }),
        );
        renderWithProviders(<SchoolSettingsScreen />);

        await screen.findByDisplayValue('+48 500 100 200');
        fireEvent.press(screen.getByText('Zapisz kontakt'));

        expect(
            await screen.findByText(
                'Upewnij się, że to pole ma nie więcej niż 32 znaki.',
            ),
        ).toBeTruthy();
        // Two sentences, two fields: joined on one form line they would not match.
        expect(screen.getByText('Wprowadź poprawny adres URL.')).toBeTruthy();
        // Said once, on the field: the form's own failure line stays empty.
        await waitFor(() =>
            expect(
                screen.queryByText(
                    'Nie udało się zapisać ustawień szkoły. Spróbuj ponownie.',
                ),
            ).toBeNull(),
        );
    });

    it('confirms a save and sends the typed contact', async () => {
        jest.mocked(updateSchoolSettings).mockResolvedValue({});
        renderWithProviders(<SchoolSettingsScreen />);

        const phone = await screen.findByDisplayValue('+48 500 100 200');
        fireEvent.changeText(phone, '+48 600 700 800');
        fireEvent.press(screen.getByText('Zapisz kontakt'));

        expect(await screen.findByText('Zapisano.')).toBeTruthy();
        expect(updateSchoolSettings).toHaveBeenCalledWith(
            'school-1',
            expect.objectContaining({ phone: '+48 600 700 800' }),
            '2026-10-20T09:15:00.123456+02:00',
        );
    });

    it('shows the backend refusal when the settings changed in the meantime', async () => {
        jest.mocked(updateSchoolSettings).mockRejectedValue(
            new ApiError(409, 'Conflict', {
                detail: 'Ten wpis zmienił się, zanim zapisałeś swoje zmiany.',
            }),
        );
        renderWithProviders(<SchoolSettingsScreen />);

        await screen.findByDisplayValue('+48 500 100 200');
        fireEvent.press(screen.getByText('Zapisz kontakt'));

        expect(
            await screen.findByText(
                'Ten wpis zmienił się, zanim zapisałeś swoje zmiany.',
            ),
        ).toBeTruthy();
    });
});
