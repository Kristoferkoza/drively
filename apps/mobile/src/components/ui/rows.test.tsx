import { View } from 'react-native';

import { render, screen } from '@testing-library/react-native';

import { Text } from './Text';
import { mapRows, rowPosition } from './rows';

describe('mapRows', () => {
    it('tells only the final row that it is last', () => {
        render(
            <View>
                {mapRows(['Anna', 'Jan', 'Ola'], (name, { last }) => (
                    <Text key={name}>{last ? `${name} (ostatni)` : name}</Text>
                ))}
            </View>,
        );

        expect(screen.getByText('Anna')).toBeTruthy();
        expect(screen.getByText('Jan')).toBeTruthy();
        expect(screen.getByText('Ola (ostatni)')).toBeTruthy();
    });

    it('marks a lone row as both first and last', () => {
        expect(rowPosition(0, ['only'])).toEqual({
            index: 0,
            first: true,
            last: true,
        });
        expect(rowPosition(1, ['a', 'b', 'c'])).toEqual({
            index: 1,
            first: false,
            last: false,
        });
    });
});
