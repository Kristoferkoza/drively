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
        // Uppercase is done via textTransform in the styles; the content stays as passed in props.
        expect(screen.getByText('Kategoria')).toBeTruthy();
    });
});
