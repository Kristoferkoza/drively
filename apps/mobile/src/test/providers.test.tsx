import { Text as RNText } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { useSession } from '@/lib/auth/session';
import { saveTokens } from '@/lib/auth/storage';
import { renderWithProviders, screen } from '@/test';

// Reads the session context, so it only renders inside the provider stack —
// exercises SessionProvider + the mocked SecureStore together.
function SessionProbe() {
    const { status } = useSession();
    return <RNText>{status}</RNText>;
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
