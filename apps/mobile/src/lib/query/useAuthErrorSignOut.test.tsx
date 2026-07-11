import { Text as RNText } from 'react-native';

import { ApiError, AuthError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';
import { saveTokens } from '@/lib/auth/storage';
import { mockFetchJson, renderWithProviders, screen } from '@/test';

import { useAuthErrorSignOut } from './useAuthErrorSignOut';

function Probe({ error }: { error: unknown }) {
    const { status } = useSession();
    useAuthErrorSignOut(error);
    return <RNText>{status}</RNText>;
}

describe('useAuthErrorSignOut', () => {
    it('signs out on an AuthError', async () => {
        await saveTokens('access-1', 'refresh-1');
        mockFetchJson({}, 200); // best-effort logout during signOut

        renderWithProviders(<Probe error={new AuthError()} />);

        expect(await screen.findByText('guest')).toBeTruthy();
    });

    it('ignores a non-auth ApiError', async () => {
        await saveTokens('access-1', 'refresh-1');

        renderWithProviders(<Probe error={new ApiError(500, 'Boom')} />);

        // Stays authenticated: a 500 is not a session problem.
        expect(await screen.findByText('authenticated')).toBeTruthy();
    });
});
