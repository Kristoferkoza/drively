import { render, screen } from '@testing-library/react-native';
import { Car } from 'lucide-react-native';

import { SignTile } from './SignTile';

// The tile is decorative (hidden from assistive technology like web
// aria-hidden), so queries must explicitly reach for hidden elements;
// that itself confirms the hiding.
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
    it('carries the brand', () => {
        // The failure tone went with the prop nothing could pass: EmptyState is
        // the only way to get a tile on screen and never forwarded it, so a red
        // tile was unreachable and the test for it was passing on a code path
        // no user could reach.
        render(<SignTile icon={Car} variant="solid" />);
        expect(
            String(
                screen.getByTestId('sign-tile', queryOptions).props.className,
            ),
        ).toContain('bg-primary');
    });

    // The plate is a flat sign, not a lamp (DESIGN.md par. 5, owner 2026-07-27).
    // The glow was removed from web then and stayed here behind a colour-scheme
    // check, which is how it came back through the side door (L26-HYG-05).
    it.each([['solid'], ['soft']] as const)(
        'draws no glow in the %s variant, in either theme',
        (variant) => {
            render(<SignTile icon={Car} variant={variant} />);
            const tile = screen.getByTestId('sign-tile', queryOptions);
            const style = [tile.props.style].flat(Infinity).filter(Boolean);
            expect(style.some((entry) => entry && 'boxShadow' in entry)).toBe(
                false,
            );
        },
    );
});
