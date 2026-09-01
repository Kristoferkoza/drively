import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import LegalConsentScreen from '../../../app/zgody';
import { acceptLegalDocuments, fetchMe } from './api';

// The screen names itself on the Tablica header instead of a navigator header,
// and redirects with `router`; neither needs a real navigator to test what this
// file is about.
jest.mock('expo-router', () => ({
    router: { replace: jest.fn() },
    Redirect: () => null,
}));

jest.mock('./api', () => ({
    fetchMe: jest.fn(),
    acceptLegalDocuments: jest.fn(),
}));

const mockedFetchMe = fetchMe as jest.MockedFunction<typeof fetchMe>;
const mockedAccept = acceptLegalDocuments as jest.MockedFunction<
    typeof acceptLegalDocuments
>;

const account = (
    pendingLegalDocuments: string[],
    currentLegalVersions: Record<string, string> = {
        terms: '2.0',
        privacy: '1.0',
    },
) =>
    ({
        uuid: 'user-1',
        email: 'kursant@example.com',
        pendingLegalDocuments,
        currentLegalVersions,
    }) as unknown as Awaited<ReturnType<typeof fetchMe>>;

const givenAccount = (...args: Parameters<typeof account>) => {
    mockedFetchMe.mockResolvedValue(account(...args));
};

describe('LegalConsentScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockedAccept.mockResolvedValue(
            {} as unknown as Awaited<ReturnType<typeof acceptLegalDocuments>>,
        );
    });

    it('asks only about the document that is owed, with its version', async () => {
        givenAccount(['terms']);

        renderWithProviders(<LegalConsentScreen />);

        expect(
            await screen.findByText('Akceptuję: Regulamin, wersja 2.0'),
        ).toBeTruthy();
        expect(
            screen.queryByText(/Akceptuję: Polityka prywatności/),
        ).toBeNull();
    });

    it('keeps the consent verb in the name every checkbox announces', async () => {
        // The section label above the rows is read once, before the first row.
        // Somebody who lands on the second box, or re-reads a box already
        // ticked, has to hear from the control itself that ticking it registers
        // consent, not just the name of a document.
        givenAccount(['terms', 'privacy']);

        renderWithProviders(<LegalConsentScreen />);

        expect(
            await screen.findByLabelText('Akceptuję: Regulamin, wersja 2.0'),
        ).toBeTruthy();
        expect(
            screen.getByLabelText(
                'Akceptuję: Polityka prywatności, wersja 1.0',
            ),
        ).toBeTruthy();
    });

    it('names the document behind each link, so the two differ', async () => {
        // Both documents can be owed at once, and two links announced with the
        // same name say nothing about which of the two texts either opens.
        givenAccount(['terms', 'privacy']);

        renderWithProviders(<LegalConsentScreen />);

        expect(
            await screen.findByLabelText(
                'Przeczytaj: Regulamin, otwiera się w przeglądarce',
            ),
        ).toBeTruthy();
        expect(
            screen.getByLabelText(
                'Przeczytaj: Polityka prywatności, otwiera się w przeglądarce',
            ),
        ).toBeTruthy();
    });

    it('waits for the answer instead of asking about an empty list', async () => {
        givenAccount(['terms']);

        renderWithProviders(<LegalConsentScreen />);

        // Synchronously, before the mocked promise settles: the headline over
        // an empty list reads as "nothing to accept" on the one screen that
        // exists because something is owed.
        expect(screen.getByLabelText('Wczytuję dokumenty')).toBeTruthy();
        expect(screen.queryByText(/Akceptuję:/)).toBeNull();

        expect(
            await screen.findByText('Akceptuję: Regulamin, wersja 2.0'),
        ).toBeTruthy();
    });

    it('asks the user to update instead of looping on a document it cannot describe', async () => {
        // A key this build does not know (not terms/privacy). The app-layout gate
        // redirects here on the RAW pending list; if this screen bounced back to
        // "/" whenever it could not describe a document, the two would loop with
        // no exit but reinstalling. It must block with an update message instead.
        givenAccount(['marketing'], { marketing: '1.0' });

        renderWithProviders(<LegalConsentScreen />);

        expect(await screen.findByText('Zaktualizuj aplikację')).toBeTruthy();
        expect(screen.queryByText(/Akceptuję/)).toBeNull();
    });

    it('sends the version the backend reported, for the owed document only', async () => {
        givenAccount(['terms']);

        renderWithProviders(<LegalConsentScreen />);
        fireEvent.press(
            await screen.findByText('Akceptuję: Regulamin, wersja 2.0'),
        );
        fireEvent.press(screen.getByText('Akceptuję i przechodzę dalej'));

        await waitFor(() =>
            expect(mockedAccept).toHaveBeenCalledWith(['terms'], {
                terms: '2.0',
            }),
        );
    });

    it('does not accept anything until every document is ticked', async () => {
        givenAccount(['terms', 'privacy']);

        renderWithProviders(<LegalConsentScreen />);
        fireEvent.press(
            await screen.findByText('Akceptuję: Regulamin, wersja 2.0'),
        );
        fireEvent.press(screen.getByText('Akceptuję i przechodzę dalej'));

        await waitFor(() => expect(mockedAccept).not.toHaveBeenCalled());
    });
});
