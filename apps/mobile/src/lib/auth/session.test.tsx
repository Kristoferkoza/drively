import { Pressable, Text as RNText } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import { QueryClient, useMutation, useQuery } from '@tanstack/react-query';

import {
    getActiveSchoolUuid,
    setActiveSchoolUuid,
} from '@/features/memberships/activeSchoolStorage';
import { ApiError, AuthError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';
import { saveTokens } from '@/lib/auth/storage';
import {
    fireEvent,
    mockFetchJson,
    renderWithProviders,
    screen,
    waitFor,
} from '@/test';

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

function FailingQuery({ id, error }: { id: string; error: unknown }) {
    useQuery({ queryKey: ['probe', id], queryFn: () => Promise.reject(error) });
    return null;
}

// Queries start once the session is known, as they do behind the app layouts.
function QueryProbe({ errors }: { errors: unknown[] }) {
    const { status } = useSession();
    return (
        <>
            <RNText>{status}</RNText>
            {status === 'authenticated' &&
                errors.map((error, index) => (
                    <FailingQuery
                        key={index}
                        id={String(index)}
                        error={error}
                    />
                ))}
        </>
    );
}

function MutationProbe({ error }: { error: unknown }) {
    const { status } = useSession();
    const save = useMutation({ mutationFn: () => Promise.reject(error) });
    return (
        <>
            <RNText>{status}</RNText>
            <Pressable onPress={() => save.mutate()}>
                <RNText>zapisz</RNText>
            </Pressable>
        </>
    );
}

const logoutCalls = (fetchMock: jest.Mock) =>
    fetchMock.mock.calls.filter(([url]) =>
        String(url).includes('/auth/logout/'),
    ).length;

describe('SessionProvider AuthError subscription', () => {
    it('signs out when a mutation fails with an AuthError', async () => {
        await saveTokens('access-1', 'refresh-1');
        mockFetchJson({}, 200);

        renderWithProviders(<MutationProbe error={new AuthError()} />);
        await screen.findByText('authenticated');

        fireEvent.press(screen.getByText('zapisz'));

        expect(await screen.findByText('guest')).toBeTruthy();
    });

    it('signs out when a query fails with an AuthError', async () => {
        await saveTokens('access-1', 'refresh-1');
        mockFetchJson({}, 200);

        renderWithProviders(<QueryProbe errors={[new AuthError()]} />);

        expect(await screen.findByText('guest')).toBeTruthy();
    });

    it('keeps the session on an error that is not about authentication', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({}, 200);

        renderWithProviders(
            <MutationProbe error={new ApiError(500, 'Boom')} />,
        );
        await screen.findByText('authenticated');
        fireEvent.press(screen.getByText('zapisz'));

        await waitFor(() =>
            expect(screen.getByText('authenticated')).toBeTruthy(),
        );
        expect(logoutCalls(fetchMock)).toBe(0);
    });

    it('signs out once when several requests fail with an AuthError together', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({}, 200);

        renderWithProviders(
            <QueryProbe
                errors={[new AuthError(), new AuthError(), new AuthError()]}
            />,
        );
        await screen.findByText('guest');

        expect(logoutCalls(fetchMock)).toBe(1);
    });

    it('does not sign out a guest', async () => {
        mockFetchJson({}, 200);
        // A sign-out empties the cache, so data that survives proves none ran.
        const client = createPersistentQueryClient();
        client.setQueryData(STALE_QUERY_KEY, { belongsTo: 'guest' });

        renderWithProviders(<MutationProbe error={new AuthError()} />, {
            client,
        });
        await screen.findByText('guest');
        fireEvent.press(screen.getByText('zapisz'));

        await waitFor(() => expect(screen.getByText('guest')).toBeTruthy());
        expect(client.getQueryData(STALE_QUERY_KEY)).toEqual({
            belongsTo: 'guest',
        });
    });
});
