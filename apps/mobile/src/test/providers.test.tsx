import { Pressable, Text as RNText } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import { EmptyState } from '@/components/ui/EmptyState';
import { useSession } from '@/lib/auth/session';
import { saveTokens } from '@/lib/auth/storage';
import { fireEvent, renderWithProviders, screen } from '@/test';

// Reads the session context, so it only renders inside the provider stack —
// exercises SessionProvider + the mocked SecureStore together.
function SessionProbe() {
    const { status, storageFailed, retryStorage } = useSession();
    return (
        <>
            <RNText>{status}</RNText>
            <RNText>{storageFailed ? 'storage-failed' : 'storage-ok'}</RNText>
            <Pressable onPress={retryStorage}>
                <RNText>retry</RNText>
            </Pressable>
        </>
    );
}

describe('renderWithProviders', () => {
    it('renders a component inside the app provider stack', async () => {
        renderWithProviders(
            <EmptyState title="Brak danych" description="Nic tu nie ma" />,
        );

        // await a query so SessionProvider's async mount effect (getTokens ->
        // setStatus) settles inside act rather than after the test.
        expect(await screen.findByText('Brak danych')).toBeTruthy();
        expect(screen.getByText('Nic tu nie ma')).toBeTruthy();
    });
});

describe('SessionProvider under test', () => {
    it('resolves to guest when the keystore is empty', async () => {
        renderWithProviders(<SessionProbe />);

        // findBy* polls inside act(), so the async getTokens() -> setStatus
        // settles without an act warning.
        expect(await screen.findByText('guest')).toBeTruthy();
    });

    it('resolves to authenticated when tokens are stored', async () => {
        await saveTokens('access-token', 'refresh-token');

        renderWithProviders(<SessionProbe />);

        expect(await screen.findByText('authenticated')).toBeTruthy();
    });
});

describe('a keystore that refuses to answer (L26-MOB-B03)', () => {
    it('treats a rejected read as no token instead of waiting forever', async () => {
        // Android after a restore from backup, iOS with Keychain error -34018.
        // Before this the promise had no catch, so `status` stayed 'loading'
        // and both layouts rendered null: a white screen whose only exit was
        // uninstalling the app.
        jest.mocked(SecureStore.getItemAsync).mockRejectedValue(
            new Error('Could not decrypt the value for key'),
        );

        renderWithProviders(<SessionProbe />);

        expect(await screen.findByText('guest')).toBeTruthy();
    });

    it('says the read failed, so the sign-out is not a mystery', async () => {
        jest.mocked(SecureStore.getItemAsync).mockRejectedValue(
            new Error('nope'),
        );

        renderWithProviders(<SessionProbe />);

        expect(await screen.findByText('storage-failed')).toBeTruthy();
    });

    it('reports a healthy keystore as healthy', async () => {
        renderWithProviders(<SessionProbe />);

        expect(await screen.findByText('storage-ok')).toBeTruthy();
    });

    it('recovers when the retry succeeds', async () => {
        // mockRejectedValueOnce would not do: getTokens reads two keys in
        // parallel, so "once" covers half of one attempt.
        jest.mocked(SecureStore.getItemAsync).mockRejectedValue(
            new Error('nope'),
        );

        renderWithProviders(<SessionProbe />);
        expect(await screen.findByText('storage-failed')).toBeTruthy();

        jest.mocked(SecureStore.getItemAsync).mockResolvedValue(null);
        fireEvent.press(screen.getByText('retry'));

        expect(await screen.findByText('storage-ok')).toBeTruthy();
    });
});
