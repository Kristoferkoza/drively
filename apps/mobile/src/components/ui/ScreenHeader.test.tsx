import { render, screen } from '@testing-library/react-native';

import { ScreenHeader } from './ScreenHeader';
import { Text } from './Text';

describe('ScreenHeader', () => {
    it('names the object and shows the plate', () => {
        render(<ScreenHeader plate="B" title="Cześć, Marcin" />);
        // The plate is decoration, so it is out of the accessibility tree; the
        // title is what a screen reader announces.
        expect(
            screen.getByText('B', { includeHiddenElements: true }),
        ).toBeTruthy();
        expect(screen.getByText('Cześć, Marcin')).toBeTruthy();
    });

    it('renders stats with tabular numerals', () => {
        render(
            <ScreenHeader
                plate="L"
                title="Robert Cennik"
                stats={[{ label: 'W szkole od', value: '27.08.2026' }]}
            />,
        );
        expect(screen.getByText('27.08.2026').props.style).toEqual(
            expect.objectContaining({ fontVariant: ['tabular-nums'] }),
        );
    });

    it('hides the plate from screen readers, since the title already names the object', () => {
        render(<ScreenHeader plate="B" title="Cześć, Marcin" />);
        expect(
            screen.getByTestId('plate', {
                includeHiddenElements: true,
            }).props.accessibilityElementsHidden,
        ).toBe(true);
    });

    it('renders no stats bar when there are no stats', () => {
        render(<ScreenHeader plate="B" title="Cześć, Marcin" />);
        expect(
            screen.queryByTestId('screen-header-stats', {
                includeHiddenElements: true,
            }),
        ).toBeNull();
    });

    it('holds the stats row with a named placeholder while the stats load', () => {
        render(
            <ScreenHeader
                title="Płatność"
                statsLoading="Wczytuję dane płatności"
            />,
        );
        expect(
            screen.getByLabelText('Wczytuję dane płatności').props
                .accessibilityRole,
        ).toBe('progressbar');
    });

    it('carries whatever the screen needs below the stats', () => {
        // The learner feed puts a progress bar here: one number that belongs to
        // the object of the screen, not to a section below it.
        render(
            <ScreenHeader plate="B" title="Cześć, Marcin">
                <Text>12 z 30 godzin jazd</Text>
            </ScreenHeader>,
        );
        expect(screen.getByText('12 z 30 godzin jazd')).toBeTruthy();
    });
});
