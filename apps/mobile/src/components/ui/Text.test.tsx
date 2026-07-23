import { render, screen } from '@testing-library/react-native';

import { Heading, Label, Text } from './Text';

describe('Text roles', () => {
    it('renders body text', () => {
        render(<Text>Zwykła treść</Text>);
        expect(screen.getByText('Zwykła treść')).toBeTruthy();
    });

    it('renders heading text', () => {
        render(<Heading>Magda Adamczyk</Heading>);
        expect(screen.getByText('Magda Adamczyk')).toBeTruthy();
    });

    it('renders the uppercase label role (parity with web text-label)', () => {
        render(<Label>Kategoria</Label>);
        // Wersaliki robi textTransform w stylach — treść zostaje jak w propsach.
        expect(screen.getByText('Kategoria')).toBeTruthy();
    });
});
