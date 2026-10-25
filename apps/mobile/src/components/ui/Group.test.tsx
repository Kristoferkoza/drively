import { render, screen } from '@testing-library/react-native';

import { Group, Row, listHairlines } from './Group';

describe('Group', () => {
    it('renders its title and rows', () => {
        render(
            <Group title="Kontakt">
                <Row label="E-mail" value="a@b.pl" last />
            </Group>,
        );
        expect(screen.getByText('Kontakt')).toBeTruthy();
        expect(screen.getByText('E-mail')).toBeTruthy();
        expect(screen.getByText('a@b.pl')).toBeTruthy();
    });

    it('renders values with tabular numerals so columns line up', () => {
        render(<Row label="Telefon" value="+48 501 630 640" last />);
        expect(screen.getByText('+48 501 630 640').props.style).toEqual(
            expect.objectContaining({ fontVariant: ['tabular-nums'] }),
        );
    });

    it('marks a dangerous value in red and names why', () => {
        // Colour is never the only carrier of status (DESIGN.md §5), so the
        // hint text has to be there too.
        render(
            <Row
                label="Legitymacja"
                value="21.06.2026"
                hint="po terminie"
                danger
                last
            />,
        );
        expect(screen.getByText('po terminie')).toBeTruthy();
        expect(
            String(screen.getByText('21.06.2026').props.className),
        ).toContain('text-destructive');
    });

    it('puts a note under the row, outside the line that holds the value', () => {
        // Beside the value, a long note took the whole width on Android and
        // squeezed the status to nothing.
        const note =
            'Załączone orzeczenie jest nieczytelne i wymaga ponownego dostarczenia.';
        render(<Row label="Orzeczenie" value="Do poprawy" note={note} />);

        const insideValueLine = (text: string) => {
            for (let n = screen.getByText(text).parent; n; n = n.parent) {
                if (String(n.props.className).includes('flex-row')) return true;
            }
            return false;
        };
        expect(insideValueLine('Do poprawy')).toBe(true);
        expect(insideValueLine(note)).toBe(false);
    });

    it('renders nothing for an empty note', () => {
        render(<Row label="PKK" value="Zatwierdzony" note="" testID="row" />);
        expect(screen.getByTestId('row').children).toHaveLength(1);
    });

    it('separates every row but the last', () => {
        render(<Row label="E-mail" value="a@b.pl" testID="row" />);
        expect(String(screen.getByTestId('row').props.className)).toContain(
            'border-b',
        );
    });
});

describe('listHairlines', () => {
    it('opens a list with a top hairline and closes it without a bottom one', () => {
        // A list has no Group to draw the frame, so the first and the last row
        // carry it themselves.
        expect(listHairlines({ first: true })).toContain('border-t');
        expect(listHairlines({ last: true })).not.toContain('border-b');
        expect(listHairlines({})).toBe('border-b border-border');
    });
});
