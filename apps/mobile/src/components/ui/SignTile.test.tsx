import { render, screen } from '@testing-library/react-native';
import { Car } from 'lucide-react-native';

import { SignTile } from './SignTile';

// Kafel jest dekoracyjny (ukryty dla technologii asystujących jak web
// aria-hidden), więc zapytania muszą jawnie sięgać po elementy ukryte —
// to samo w sobie potwierdza ukrycie.
const queryOptions = { includeHiddenElements: true } as const;

describe('SignTile', () => {
    it('renders the brand tile in the solid variant', () => {
        render(<SignTile icon={Car} variant="solid" size="lg" />);
        expect(screen.getByTestId('sign-tile', queryOptions)).toBeTruthy();
    });

    it('renders the soft variant with default size', () => {
        render(<SignTile icon={Car} />);
        expect(screen.getByTestId('sign-tile', queryOptions)).toBeTruthy();
    });

    it('is hidden from assistive tech (decorative, like web aria-hidden)', () => {
        render(<SignTile icon={Car} variant="solid" />);
        expect(screen.queryByTestId('sign-tile')).toBeNull();
        const tile = screen.getByTestId('sign-tile', queryOptions);
        expect(tile.props.accessibilityElementsHidden).toBe(true);
        expect(tile.props.importantForAccessibility).toBe(
            'no-hide-descendants',
        );
    });
});
