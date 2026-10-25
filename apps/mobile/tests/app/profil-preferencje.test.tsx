import {
    fetchMe,
    fetchNotificationPreferences,
    updateNotificationPreferences,
    type NotificationPreferences,
    type User,
} from '@/features/account/api';
import { ApiError } from '@/lib/api/client';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import PreferencesScreen from '../../app/(app)/profil/preferencje';

/**
 * What this screen may claim about delivery, pinned against the backend that settles each
 * sentence, since a wrong sentence is believed and never reported.
 */
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
}));

jest.mock('@/features/account/api', () => ({
    fetchMe: jest.fn(),
    fetchNotificationPreferences: jest.fn(),
    updateNotificationPreferences: jest.fn(),
}));

const mockedMe = fetchMe as jest.MockedFunction<typeof fetchMe>;
const mockedPreferences = fetchNotificationPreferences as jest.MockedFunction<
    typeof fetchNotificationPreferences
>;
const mockedUpdate = updateNotificationPreferences as jest.MockedFunction<
    typeof updateNotificationPreferences
>;

const account: User = {
    uuid: 'user-1',
    email: 'kursant@example.com',
    pendingLegalDocuments: [],
    currentLegalVersions: {},
};

const preferences = (
    overrides: Partial<NotificationPreferences> = {},
): NotificationPreferences => ({
    email: true,
    push: true,
    sms: false,
    lessonReminders: true,
    examReminders: true,
    progressUpdates: true,
    marketing: false,
    showLearningSection: true,
    ...overrides,
});

const show = (overrides: Partial<NotificationPreferences> = {}) => {
    mockedMe.mockResolvedValue(account);
    mockedPreferences.mockResolvedValue(preferences(overrides));
    renderWithProviders(<PreferencesScreen />);
};

/** A native Switch has no gesture to press; the value change is the event. */
const toggle = async (label: string, next: boolean) => {
    fireEvent(await screen.findByLabelText(label), 'valueChange', next);
};

beforeEach(() => {
    jest.clearAllMocks();
});

describe('notification preferences screen', () => {
    // Every notification also lands in the app (`normalize_delivery_channels()`),
    // so turning e-mail off must not promise silence.
    it('says notifications still arrive in the app with e-mail off', async () => {
        show({ email: false });

        expect(
            await screen.findByText(
                /zawsze trafiają na listę powiadomień w aplikacji/i,
            ),
        ).toBeTruthy();
        expect(screen.queryByText(/nie wyślemy powiadomień/i)).toBeNull();
        expect(screen.queryByText(/dopóki nie włączysz/i)).toBeNull();
    });

    // The header answers "does anything reach me at all", so its stat has to
    // name the channel it is about. Platform delivery cannot be switched off
    // from this screen, and an unqualified "Dostarczanie" claimed it had been.
    it('names e-mail in the header stat instead of delivery in general', async () => {
        show({ email: false });

        expect(await screen.findByText('Kopia na e-mail')).toBeTruthy();
        expect(screen.getByText('Wyłączona')).toBeTruthy();
        expect(screen.queryByText('Dostarczanie')).toBeNull();
    });

    it('follows the e-mail preference in that stat', async () => {
        show({ email: true });

        expect(await screen.findByText('Włączona')).toBeTruthy();
    });

    // Reschedules and cancellations are sent without a preference check
    // (lesson_mutations.py), so the reminder switch covers the reminder only.
    it('limits the reminder switch to the reminder itself', async () => {
        show();

        expect(
            await screen.findByText('Sygnał na dobę przed umówioną jazdą.'),
        ).toBeTruthy();
        expect(screen.queryByText(/zmiany w umówionej jeździe/i)).toBeNull();
    });

    it('keeps changes to a booked lesson out of the switchable list', async () => {
        show();

        expect(
            await screen.findByText('Zmiana terminu i odwołanie jazdy'),
        ).toBeTruthy();
        expect(
            screen.getByText(/niezależnie od ustawień powyżej/i),
        ).toBeTruthy();
        expect(
            screen.queryByLabelText('Zmiana terminu i odwołanie jazdy'),
        ).toBeNull();
    });

    // Kept true at the screen and not only in the channel list:
    // nothing on the backend drains a push or an SMS delivery row.
    it('offers e-mail only, the one channel the backend drains', async () => {
        show();

        expect(await screen.findByLabelText('E-mail')).toBeTruthy();
        expect(screen.queryByLabelText('SMS')).toBeNull();
        expect(screen.queryByLabelText('Push')).toBeNull();
    });

    it('sends only the field that was switched', async () => {
        show();
        mockedUpdate.mockResolvedValue(preferences({ marketing: true }));

        await toggle('Nowości i promocje', true);

        await waitFor(() =>
            expect(mockedUpdate).toHaveBeenCalledWith({ marketing: true }),
        );
    });

    it('puts the switch back and names the failure on the row that failed', async () => {
        show();
        mockedUpdate.mockRejectedValue(
            new ApiError(400, 'Bad Request', {
                detail: 'Zapis odrzucony przez serwer.',
            }),
        );

        await toggle('Nowości i promocje', true);

        expect(
            await screen.findByText('Zapis odrzucony przez serwer.'),
        ).toBeTruthy();
        expect(screen.getByRole('alert')).toBeTruthy();
        expect(screen.getByLabelText('Nowości i promocje')).toHaveProp(
            'value',
            false,
        );
    });
});
