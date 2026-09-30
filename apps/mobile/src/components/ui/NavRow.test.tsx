import { render, screen } from '@testing-library/react-native';
import { ChevronRight, GraduationCap } from 'lucide-react-native';

import { Button } from './Button';
import { NavRow } from './NavRow';
import { Text } from './Text';

const noop = () => {};

describe('NavRow', () => {
    it('centres a one-line row instead of pinning it to the top', () => {
        // Most destinations ("Teoria", "Strefa kierowcy", ...) carry no
        // description, and a taller min-height row must not leave that single
        // line sitting at the top with empty space below it.
        render(<NavRow icon={GraduationCap} label="Teoria" onPress={noop} />);

        const row = String(screen.getByRole('button').props.className ?? '');
        expect(row).toContain('items-center');
        expect(row).not.toContain('items-start');
    });

    it('keeps a two-line row pinned to the top, icon beside the label', () => {
        render(
            <NavRow
                icon={GraduationCap}
                label="Teoria"
                description="12 z 30 godzin"
                onPress={noop}
            />,
        );

        const row = String(screen.getByRole('button').props.className ?? '');
        expect(row).toContain('items-start');
        expect(row).not.toContain('items-center');
    });

    it('carries a list row: its own name, a badge beside the label, extra lines', () => {
        // A list has no Group around it, so its first row draws the top rule,
        // and the roster rows name their kind for the screen reader.
        render(
            <NavRow
                label="Anna Nowak"
                badge={<Text>Nieaktywny</Text>}
                description="Tylko własne"
                accessibilityLabel="Pracownik Anna Nowak"
                onPress={noop}
                first
            >
                <Text>anna@example.com</Text>
            </NavRow>,
        );

        const row = screen.getByLabelText('Pracownik Anna Nowak');
        expect(String(row.props.className ?? '')).toContain('border-t');
        expect(screen.getByText('Nieaktywny')).toBeTruthy();
        expect(screen.getByText('anna@example.com')).toBeTruthy();
    });

    it('holds a label beside a badge to one line', () => {
        // A shrinking Text that wraps keeps the wrapped layout on Android and
        // paints the first line only, which silently ate a surname.
        render(
            <NavRow
                label="Justyna Nowak"
                badge={<Text>86 dni</Text>}
                onPress={noop}
            />,
        );

        expect(screen.getByText('Justyna Nowak').props.numberOfLines).toBe(1);
    });

    it('lets a label with no badge wrap, because nothing shrinks it', () => {
        render(<NavRow label="Strefa kierowcy" onPress={noop} />);

        expect(
            screen.getByText('Strefa kierowcy').props.numberOfLines,
        ).toBeUndefined();
    });

    it('reads a row with nowhere to go as one element, not a button', () => {
        // A free slot in the agenda is not a door: no role that promises one.
        render(
            <NavRow
                accessibilityLabel="Wolny termin, 10:00"
                leading={<Text>10:00</Text>}
            >
                <Text>Wolny termin</Text>
            </NavRow>,
        );

        expect(screen.queryByRole('button')).toBeNull();
        expect(screen.getByLabelText('Wolny termin, 10:00')).toBeTruthy();
        expect(screen.getByText('10:00')).toBeTruthy();
        expect(screen.UNSAFE_queryAllByType(ChevronRight)).toHaveLength(0);
    });

    it('marks one row with a stripe and keeps a button inside it reachable', () => {
        render(
            <NavRow
                accessibilityLabel="Propozycja instruktora"
                accessible={false}
                stripe="destructive"
                onPress={noop}
            >
                <Text>Propozycja instruktora</Text>
                <Button onPress={noop}>Wycofaj propozycję</Button>
            </NavRow>,
        );

        expect(
            screen.getByTestId('nav-row-stripe', {
                includeHiddenElements: true,
            }),
        ).toBeTruthy();
        expect(
            screen.getByRole('button', { name: 'Wycofaj propozycję' }),
        ).toBeTruthy();
    });

    it('acts in place without promising a destination when told so', () => {
        render(
            <NavRow
                accessibilityLabel="Nieprzeczytane. Rata opłacona"
                accessibilityHint="Oznacz jako przeczytane"
                chevron={false}
                onPress={noop}
            >
                <Text>Rata opłacona</Text>
            </NavRow>,
        );

        const row = screen.getByRole('button');
        expect(row.props.accessibilityHint).toBe('Oznacz jako przeczytane');
        expect(screen.UNSAFE_queryAllByType(ChevronRight)).toHaveLength(0);
    });
});
