import { RefreshControl, ScrollView } from 'react-native';

import { render, screen } from '@testing-library/react-native';

import { Screen } from './Screen';
import { Text } from './Text';

const hidden = { includeHiddenElements: true } as const;

describe('Screen', () => {
    it('renders its children', () => {
        render(
            <Screen>
                <Text>Treść</Text>
            </Screen>,
        );
        expect(screen.getByText('Treść')).toBeTruthy();
    });

    it('offers no pull to refresh unless the screen asks for it', () => {
        render(
            <Screen scroll>
                <Text>Treść</Text>
            </Screen>,
        );
        expect(screen.UNSAFE_queryByProps({ refreshing: false })).toBeNull();
    });

    it('wires pull to refresh when given a refetch', () => {
        render(
            <Screen scroll onRefresh={() => Promise.resolve()}>
                <Text>Treść</Text>
            </Screen>,
        );
        expect(screen.getByText('Treść', hidden)).toBeTruthy();
        expect(screen.UNSAFE_getByProps({ refreshing: false })).toBeTruthy();
    });

    // Regression: `refreshControl` held a small component that rendered a
    // RefreshControl. On Android, ScrollView clones this element and passes the
    // scrolled content as its children, so a wrapper that ignores `children`
    // rendered every pull-to-refresh screen empty: no error, no warning, an
    // app-wide blank. Jest renders the content either way, which is exactly why
    // the invariant is asserted on the element type rather than on the output.
    it('passes a RefreshControl element, not a component that renders one', () => {
        render(
            <Screen scroll onRefresh={() => Promise.resolve()}>
                <Text>Treść</Text>
            </Screen>,
        );
        const scrollView = screen.UNSAFE_getByType(ScrollView);
        expect(scrollView.props.refreshControl.type).toBe(RefreshControl);
    });
});
