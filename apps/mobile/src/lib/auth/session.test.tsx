import { Pressable, Text as RNText } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import { QueryClient } from '@tanstack/react-query';

import {
    getActiveSchoolUuid,
    setActiveSchoolUuid,
} from '@/features/memberships/activeSchoolStorage';
import { useSession } from '@/lib/auth/session';
import { saveTokens } from '@/lib/auth/storage';
import { fireEvent, mockFetchJson, renderWithProviders, screen } from '@/test';

const STALE_QUERY_KEY = ['previous-account-data'];

// `createTestQueryClient()` sets `gcTime: 0`, which would garbage-collect an
// unobserved query on its own and mask a broken fix; keep entries alive here so
// the assertions below can only pass because of `queryClient.clear()`.
function createPersistentQueryClient(): QueryClient {
    return new QueryClient({
        defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
}

function SignOutProbe() {
    const { status, signOut } = useSession();
    return (
        <>
            <RNText>{status}</RNText>
            <Pressable onPress={() => void signOut()}>
                <RNText>wyloguj</RNText>
            </Pressable>
        </>
    );
}

// Same probe, but swallows a rejected `signOut()`: used only for the test
// below, where `apiLogout()` itself is made to reject on purpose.
function ResilientSignOutProbe() {
    const { status, signOut } = useSession();
    return (
        <>
            <RNText>{status}</RNText>
            <Pressable
                onPress={() => {
                    signOut().catch(() => {
                        // Expected: apiLogout() rejected. The finally-block
                        // guarantee under test is that the cache clear and the
                        // status flip already ran before this rejection.
                    });
                }}
            >
                <RNText>wyloguj</RNText>
            </Pressable>
        </>
    );
}

describe('SessionProvider signOut', () => {
    it('clears the shared query cache so the next account starts blank', async () => {
        await saveTokens('access-1', 'refresh-1');
        mockFetchJson({}, 200); // best-effort logout during signOut

        const client = createPersistentQueryClient();
        // Seed the cache as if a previous account had already populated it
        // (the singleton QueryClient is shared by every account on this device).
        client.setQueryData(STALE_QUERY_KEY, { belongsTo: 'previous-account' });

        renderWithProviders(<SignOutProbe />, { client });
        await screen.findByText('authenticated');

        fireEvent.press(screen.getByText('wyloguj'));
        await screen.findByText('guest');

        expect(client.getQueryData(STALE_QUERY_KEY)).toBeUndefined();
    });

    it('forgets which school the previous person worked in', async () => {
        // The cache is cleared on sign-out, but the active school lives in
        // SecureStore, so without this the next account starts pointed at a
        // school it may not even belong to.
        await saveTokens('access-1', 'refresh-1');
        await setActiveSchoolUuid('school-of-the-previous-account');
        mockFetchJson({}, 200);

        renderWithProviders(<SignOutProbe />, {
            client: createPersistentQueryClient(),
        });
        await screen.findByText('authenticated');

        fireEvent.press(screen.getByText('wyloguj'));
        await screen.findByText('guest');

        expect(await getActiveSchoolUuid()).toBeNull();
    });

    it('still clears the cache and drops to guest when apiLogout itself rejects', async () => {
        await saveTokens('access-1', 'refresh-1');
        mockFetchJson({}, 200);
        // Simulates the same SecureStore and Keychain failure class the app
        // (Android after a restore from backup, iOS Keychain error -34018),
        // this time surfacing while `logout()` clears the stored tokens.
        jest.mocked(SecureStore.deleteItemAsync).mockRejectedValueOnce(
            new Error('Could not delete the value for key'),
        );

        const client = createPersistentQueryClient();
        client.setQueryData(STALE_QUERY_KEY, { belongsTo: 'previous-account' });

        renderWithProviders(<ResilientSignOutProbe />, { client });
        await screen.findByText('authenticated');

        fireEvent.press(screen.getByText('wyloguj'));
        await screen.findByText('guest');

        expect(client.getQueryData(STALE_QUERY_KEY)).toBeUndefined();
    });
});
