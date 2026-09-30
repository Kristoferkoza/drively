import { fetchMe, type User } from '@/features/account/api';
import { deleteAccount } from '@/features/account/security';
import { ApiError } from '@/lib/api/client';
import { saveTokens } from '@/lib/auth/storage';
import {
    fireEvent,
    mockFetchJson,
    renderWithProviders,
    screen,
    waitFor,
} from '@/test';

import DeleteAccountScreen from '../../app/(app)/profil/usun-konto';

/**
 * What this screen may claim erasure does, pinned against `anonymize_user`: the account row,
 * review snapshots, social identities and the avatar go, while courses, lessons, payments and
 * the enrollment snapshot stay, as regulators and the store policies read it literally.
 */
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
}));

jest.mock('@/features/account/api', () => ({
    fetchMe: jest.fn(),
}));

jest.mock('@/features/account/security', () => ({
    ...jest.requireActual<object>('@/features/account/security'),
    deleteAccount: jest.fn(),
}));

const mockedMe = fetchMe as jest.MockedFunction<typeof fetchMe>;
const mockedDelete = deleteAccount as jest.MockedFunction<typeof deleteAccount>;

const account: User = {
    uuid: 'user-1',
    email: 'kursant@example.com',
    hasPassword: true,
    pendingLegalDocuments: [],
    currentLegalVersions: {},
};

/** Renders and waits for the identity read, so nothing settles after the test. */
const show = async (overrides: Partial<User> = {}) => {
    mockedMe.mockResolvedValue({ ...account, ...overrides });
    renderWithProviders(<DeleteAccountScreen />);
    await screen.findByText('kursant@example.com');
};

const confirmField = () => screen.getByLabelText(/Potwierdzenie usunięcia/);

const passwordField = () => screen.getByLabelText('Obecne hasło');

const confirmButton = () =>
    screen.getByRole('button', { name: 'Usuń konto na zawsze' });

beforeEach(() => {
    jest.clearAllMocks();
    mockedDelete.mockResolvedValue(undefined);
    // `signOut()` posts the refresh token to the logout endpoint on the way out.
    mockFetchJson({}, 204);
});

describe('delete account screen', () => {
    it('says the access is lost, not that the records disappear', async () => {
        await show();

        expect(
            screen.getByText('Tracisz dostęp do kursów, jazd i dokumentów'),
        ).toBeTruthy();
        expect(screen.queryByText(/znika/i)).toBeNull();
        expect(screen.queryByText(/usuwamy kursy/i)).toBeNull();
    });

    it('keeps the retention notice as wide as the retention is', async () => {
        await show();

        expect(
            screen.getByText(
                'Szkoła zachowa dane wymagane przepisami o prowadzeniu kursu',
            ),
        ).toBeTruthy();
        // The school keeps the enrollment snapshot (full name and birth date)
        // and every payment and lesson, not one document.
        expect(
            screen.getByText(/Imię i nazwisko oraz data urodzenia/),
        ).toBeTruthy();
        expect(screen.getByText(/zostaje adres e-mail/)).toBeTruthy();
        expect(
            screen.getByText(/Jazdy, płatności i dokumentacja/),
        ).toBeTruthy();
        expect(
            screen.queryByText('Szkoła zachowa dokumentację kursu'),
        ).toBeNull();
    });

    it('states the irreversibility on a line of its own', async () => {
        await show();

        expect(screen.getByText('Tej operacji nie cofniemy.')).toBeTruthy();
    });

    it('names the account being erased without titling the screen with it', async () => {
        await show();

        expect(screen.getByText('Usunięcie konta')).toBeTruthy();
    });

    it('keeps the button locked until the exact phrase and the password are typed', async () => {
        await show();

        expect(confirmButton()).toBeDisabled();
        expect(
            screen.getByText(
                'Przycisk odblokuje się po wpisaniu potwierdzenia.',
            ),
        ).toBeTruthy();

        fireEvent.changeText(confirmField(), 'usuń konto');
        expect(confirmButton()).toBeDisabled();

        fireEvent.changeText(confirmField(), '  USUŃ KONTO  ');
        expect(confirmButton()).toBeDisabled();
        expect(
            screen.getByText(
                'Przycisk odblokuje się po wpisaniu obecnego hasła.',
            ),
        ).toBeTruthy();

        fireEvent.changeText(passwordField(), 'haslo123');
        expect(confirmButton()).toBeEnabled();
    });

    it('lets an account without a password confirm with the phrase alone', async () => {
        await show({ hasPassword: false });

        expect(screen.queryByLabelText('Obecne hasło')).toBeNull();

        fireEvent.changeText(confirmField(), 'USUŃ KONTO');
        expect(confirmButton()).toBeEnabled();
    });

    it('announces the phrase on the field a screen reader actually reads', async () => {
        await show();

        expect(
            screen.getByLabelText(
                'Potwierdzenie usunięcia konta, wpisz „USUŃ KONTO”',
            ),
        ).toBeTruthy();
    });

    it('sends the trimmed phrase with this device refresh token', async () => {
        await saveTokens('access-1', 'refresh-1');
        await show();

        fireEvent.changeText(confirmField(), '  USUŃ KONTO  ');
        fireEvent.changeText(passwordField(), 'haslo123');
        fireEvent.press(confirmButton());

        await waitFor(() =>
            expect(mockedDelete).toHaveBeenCalledWith({
                confirmation: 'USUŃ KONTO',
                currentPassword: 'haslo123',
                refresh: 'refresh-1',
            }),
        );
    });

    it('does not hand the form back once the account is gone', async () => {
        await show();

        fireEvent.changeText(confirmField(), 'USUŃ KONTO');
        fireEvent.changeText(passwordField(), 'haslo123');
        // Captured before the press, since loading swaps the label for a spinner;
        // named, since the password reveal toggle is a second button.
        const button = confirmButton();
        fireEvent.press(button);

        // `signOut()` empties the query cache. An observer switched back on
        // here would refetch `keys.me.all` with no token, throw `AuthError` and sign
        // the session out a second time on the way to the login screen.
        await waitFor(() => expect(button).toBeBusy());
        expect(mockedMe).toHaveBeenCalledTimes(1);
    });

    it('repeats the field message the backend gave for a wrong password', async () => {
        await show();
        mockedDelete.mockRejectedValue(
            new ApiError(400, 'Bad Request', {
                currentPassword: 'Obecne hasło jest nieprawidłowe.',
            }),
        );

        fireEvent.changeText(confirmField(), 'USUŃ KONTO');
        fireEvent.changeText(passwordField(), 'zle-haslo');
        fireEvent.press(confirmButton());

        expect(
            await screen.findByText('Obecne hasło jest nieprawidłowe.'),
        ).toBeTruthy();
        expect(screen.getByRole('alert')).toBeTruthy();
        // The failure hands the form back, so the same fix can be retried.
        expect(confirmButton()).toBeEnabled();
    });
});
