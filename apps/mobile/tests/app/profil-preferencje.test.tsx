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
 * What this screen is allowed to claim about delivery.
 *
 * Three of the four defects found in the rebuilt screen were sentences, not
 * code: the kind a reader believes, acts on, and never reports. Nothing pinned
 * them, so they are pinned here against the backend that settles each one.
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
    // normalize_delivery_channels() (users/services/notifications.py) defaults
    // every notification to PLATFORM and writes it DELIVERED on the spot, so
    // the in-app list keeps filling with e-mail off. A sentence promising
    // silence sends a learner away certain that reminders stopped, while they
    // keep arriving on the notifications tab.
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

    // LESSON_RESCHEDULED and LESSON_CANCELLED are created in
    // schools/services/lesson_mutations.py with no preference check, so the
    // reminder switch does not govern them. Saying it did put two opposite
    // rules for one subject in the same list.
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

    // L26-KOM-04, kept true at the screen and not only in the channel list:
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
            new ApiError(400, 'Zapis odrzucony przez serwer.'),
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
