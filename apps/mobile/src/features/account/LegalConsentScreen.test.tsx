import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import LegalConsentScreen from '../../../app/zgody';
import { acceptLegalDocuments, fetchMe } from './api';

// The screen declares its own header through Stack.Screen and redirects with
// router; neither needs a real navigator to test what this file is about.
jest.mock('expo-router', () => ({
    router: { replace: jest.fn() },
    Redirect: () => null,
    Stack: { Screen: () => null },
}));

jest.mock('./api', () => ({
    fetchMe: jest.fn(),
    acceptLegalDocuments: jest.fn(),
}));

const mockedFetchMe = fetchMe as jest.MockedFunction<typeof fetchMe>;
const mockedAccept = acceptLegalDocuments as jest.MockedFunction<
    typeof acceptLegalDocuments
>;

const givenAccount = (
    pendingLegalDocuments: string[],
    currentLegalVersions: Record<string, string> = {
        terms: '2.0',
        privacy: '1.0',
    },
) => {
    mockedFetchMe.mockResolvedValue({
        uuid: 'user-1',
        email: 'kursant@example.com',
        pendingLegalDocuments,
        currentLegalVersions,
    } as unknown as Awaited<ReturnType<typeof fetchMe>>);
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
            await screen.findByText('Akceptuję regulamin w wersji 2.0'),
        ).toBeTruthy();
        expect(screen.queryByText(/Akceptuję polityka prywatności/)).toBeNull();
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
            await screen.findByText('Akceptuję regulamin w wersji 2.0'),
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
            await screen.findByText('Akceptuję regulamin w wersji 2.0'),
        );
        fireEvent.press(screen.getByText('Akceptuję i przechodzę dalej'));

        await waitFor(() => expect(mockedAccept).not.toHaveBeenCalled());
    });
});
