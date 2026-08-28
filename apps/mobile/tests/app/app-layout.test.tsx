import { type ReactNode } from 'react';

import { fetchMe } from '@/features/account/api';
import { saveTokens } from '@/lib/auth/storage';
import { renderWithProviders, screen } from '@/test';

import AppLayout from '../../app/(app)/_layout';

// QA-MOBILE-001: this Stack wraps the `(tabs)` group with no per-screen title,
// so its default header fell back to the raw route segment name and the user
// saw the literal text "(tabs)" on every primary tab. The fix is a
// `Stack.Screen` override that hides that header (the tab bar already renders
// its own). This test only cares about that override, so the tab bar,
// notifications and school membership are stood in for.
jest.mock('expo-router', () => {
    // require, not import: jest hoists this factory above the import block,
    // so a value imported at the top is not in scope when it runs.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Text } = require('react-native') as typeof import('react-native');

    function MockStack({ children }: { children?: ReactNode }) {
        return <>{children}</>;
    }
    function MockStackScreen({
        name,
        options,
    }: {
        name: string;
        options?: Record<string, unknown>;
    }) {
        return (
            <Text testID={`stack-screen:${name}`}>
                {JSON.stringify(options ?? {})}
            </Text>
        );
    }
    MockStack.Screen = MockStackScreen;

    return {
        Redirect: () => null,
        Stack: MockStack,
    };
});

jest.mock('@/features/account/api', () => ({
    fetchMe: jest.fn(),
}));

jest.mock('@/features/memberships/ActiveSchoolProvider', () => ({
    ActiveSchoolProvider: ({ children }: { children: ReactNode }) => children,
}));

const mockedFetchMe = fetchMe as jest.MockedFunction<typeof fetchMe>;

describe('AppLayout', () => {
    beforeEach(async () => {
        jest.clearAllMocks();
        await saveTokens('access-1', 'refresh-1');
        mockedFetchMe.mockResolvedValue({
            uuid: 'user-1',
            email: 'kursant@example.com',
            pendingLegalDocuments: [],
            currentLegalVersions: {},
        } as unknown as Awaited<ReturnType<typeof fetchMe>>);
    });

    it('hides the Stack header for the (tabs) group instead of leaking its route segment name', async () => {
        renderWithProviders(<AppLayout />);

        const tabsScreen = await screen.findByTestId('stack-screen:(tabs)');
        expect(JSON.parse(tabsScreen.props.children)).toEqual({
            headerShown: false,
        });
    });
});
