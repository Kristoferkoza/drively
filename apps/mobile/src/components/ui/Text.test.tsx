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

// NativeWind resolves a same-property tie by stylesheet order, not by the order
// of classes in the attribute, so a default colour left in place beats any
// override whose token sorts earlier in the alphabet. That silently swallowed
// `text-destructive` on every error and validation message in the app. These
// tests fail if the default colour comes back.
describe('Text colour override', () => {
    const classesOf = (label: string) =>
        String(screen.getByText(label).props.className ?? '').split(/\s+/);

    it('keeps its default colour when the caller names none', () => {
        render(<Text>Zwykła treść</Text>);
        expect(classesOf('Zwykła treść')).toContain('text-foreground');
    });

    it('drops its default colour when the caller names one', () => {
        render(<Text className="text-destructive">Błąd</Text>);
        const classes = classesOf('Błąd');
        expect(classes).toContain('text-destructive');
        expect(classes).not.toContain('text-foreground');
    });

    it('treats a size class as a size, not a colour', () => {
        render(<Text className="text-dense">Mniejsza treść</Text>);
        expect(classesOf('Mniejsza treść')).toContain('text-foreground');
    });

    it('drops the heading default colour for an override', () => {
        render(<Heading className="text-destructive">Nagłówek</Heading>);
        const classes = classesOf('Nagłówek');
        expect(classes).toContain('text-destructive');
        expect(classes).not.toContain('text-foreground');
    });

    it('drops the label default colour for an override', () => {
        render(<Label className="text-destructive">Etykieta</Label>);
        const classes = classesOf('Etykieta');
        expect(classes).toContain('text-destructive');
        expect(classes).not.toContain('text-muted-foreground');
    });
});
