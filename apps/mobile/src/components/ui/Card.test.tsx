import { render, screen } from '@testing-library/react-native';

import { Card } from './Card';
import { Text } from './Text';

describe('Card weights', () => {
    it('defaults to the plain weight so existing screens do not move', () => {
        render(
            <Card testID="card">
                <Text>Treść</Text>
            </Card>,
        );
        expect(String(screen.getByTestId('card').props.className)).toContain(
            'border-border',
        );
    });

    it('renders the section marker, hidden from screen readers', () => {
        render(
            <Card marker testID="card">
                <Text>Treść</Text>
            </Card>,
        );
        // `includeHiddenElements` is the assertion: the marker is decoration,
        // so it must be in the tree and out of the accessibility tree at once.
        expect(
            screen.getByTestId('card-marker', { includeHiddenElements: true }),
        ).toBeTruthy();
        expect(screen.queryByTestId('card-marker')).toBeNull();
    });

    it('has no marker by default', () => {
        render(
            <Card testID="card">
                <Text>Treść</Text>
            </Card>,
        );
        expect(
            screen.queryByTestId('card-marker', {
                includeHiddenElements: true,
            }),
        ).toBeNull();
    });

    it('drops the border on the quiet weight', () => {
        render(
            <Card weight="quiet" testID="card">
                <Text>Cicha</Text>
            </Card>,
        );
        expect(
            String(screen.getByTestId('card').props.className),
        ).not.toContain('border-border');
    });

    it('keeps the caller className on the same node as the padding', () => {
        // 81 files pass layout classes like `gap-2` to Card and expect them to
        // apply to the children. Moving them onto a wrapper would break every
        // one of those silently, so the primitive stays a single node.
        render(
            <Card className="gap-2" testID="card">
                <Text>Treść</Text>
            </Card>,
        );
        const classes = String(screen.getByTestId('card').props.className);
        expect(classes).toContain('gap-2');
        expect(classes).toContain('p-4');
    });
});
