import { render, screen } from '@testing-library/react-native';

import { Badge } from './Badge';

// L26-DS-07: status tone variants, each renders a label; the glyphs are
// mirrored on the implementation side from the web BADGE_VARIANT_ICON.
describe('Badge', () => {
    it.each([
        ['success', 'Aktywny'],
        ['warning', 'Serwis'],
        ['destructive', 'Wycofany'],
        ['pending', 'Oczekuje'],
        ['secondary', 'Nieaktywny'],
        ['default', 'Zakończony'],
    ] as const)('renders the %s tone with its label', (variant, label) => {
        render(<Badge variant={variant}>{label}</Badge>);
        expect(screen.getByText(label)).toBeTruthy();
    });
});
