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
});
