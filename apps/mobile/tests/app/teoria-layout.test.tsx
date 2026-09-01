import { type ReactNode } from 'react';

import { render } from '@testing-library/react-native';

import { fetchMe } from '@/features/account/api';
import { saveTokens } from '@/lib/auth/storage';
import { renderWithProviders } from '@/test';

import TheoryLayout from '../../app/(app)/(tabs)/teoria/_layout';
import AppLayout from '../../app/(app)/_layout';

/**
 * What the Teoria stack owes the screens inside it.
 *
 * Same shape as `app-layout.test.tsx` (QA-MOBILE-001): expo-router's `Stack` is
 * mocked so the options a layout declares can be read back as serialised JSON,
 * which is the only output a layout has. Only the app stack needs the provider
 * stack; this layout reads nothing but the theme.
 *
 * Two regressions are pinned. A `headerShown: true` default stacks a native bar
 * reading "Kategorie" on top of the Tablica that `kategorie/index.tsx` already
 * draws, and a header themed for this tab alone makes /teoria/historia look
 * unlike every other pushed screen in the product.
 */
jest.mock('expo-router', () => {
    // require, not import: jest hoists this factory above the import block,
    // so a value imported at the top is not in scope when it runs.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Text } = require('react-native') as typeof import('react-native');

    function MockStack({
        children,
        screenOptions,
    }: {
        children?: ReactNode;
        screenOptions?: Record<string, unknown>;
    }) {
        return (
            <>
                <Text testID="stack-options">
                    {JSON.stringify(screenOptions ?? {})}
                </Text>
                {children}
            </>
        );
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

// Everything the native header is dressed with. `headerShown` is left out on
// purpose: it is the one option the two stacks are meant to disagree on.
const HEADER_KEYS = [
    'headerStyle',
    'headerTintColor',
    'headerShadowVisible',
    'contentStyle',
] as const;

function optionsOf(node: { props: Record<string, unknown> }) {
    return JSON.parse(String(node.props.children)) as Record<string, unknown>;
}

function headerTheme(options: Record<string, unknown>) {
    return Object.fromEntries(HEADER_KEYS.map((key) => [key, options[key]]));
}

describe('TheoryLayout', () => {
    it('hides the header by default, so a screen drawing its own Tablica gets no second bar', () => {
        const theory = render(<TheoryLayout />);

        expect(optionsOf(theory.getByTestId('stack-options'))).toMatchObject({
            headerShown: false,
        });
    });

    it('names the hub so a pushed screen does not offer a back button labelled "index"', () => {
        const theory = render(<TheoryLayout />);

        expect(optionsOf(theory.getByTestId('stack-screen:index'))).toEqual({
            title: 'Teoria',
        });
    });

    it('dresses the header exactly like the app stack', async () => {
        await saveTokens('access-1', 'refresh-1');
        mockedFetchMe.mockResolvedValue({
            uuid: 'user-1',
            email: 'kursant@example.com',
            pendingLegalDocuments: [],
            currentLegalVersions: {},
        } as unknown as Awaited<ReturnType<typeof fetchMe>>);

        const app = renderWithProviders(<AppLayout />);
        const appOptions = optionsOf(await app.findByTestId('stack-options'));
        app.unmount();

        const theory = render(<TheoryLayout />);
        const theoryOptions = optionsOf(theory.getByTestId('stack-options'));

        expect(headerTheme(theoryOptions)).toEqual(headerTheme(appOptions));
        expect(theoryOptions.headerStyle).toBeDefined();
    });
});
