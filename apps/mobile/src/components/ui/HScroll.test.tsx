import { fireEvent, render, screen } from '@testing-library/react-native';

import { HScroll } from './HScroll';
import { Text } from './Text';

const hidden = { includeHiddenElements: true } as const;

describe('HScroll', () => {
    it('renders its children', () => {
        render(
            <HScroll>
                <Text>Jazdy</Text>
            </HScroll>,
        );
        expect(screen.getByText('Jazdy')).toBeTruthy();
    });

    it('shows no fade until layout proves the content overflows', () => {
        // A permanent fade would lie about a list that fits.
        render(
            <HScroll>
                <Text>Jazdy</Text>
            </HScroll>,
        );
        expect(screen.queryByTestId('hscroll-fade-end', hidden)).toBeNull();
    });

    it('fades the trailing edge once the content is wider than the viewport', () => {
        render(
            <HScroll testID="chips">
                <Text>Jazdy</Text>
            </HScroll>,
        );
        const scroller = screen.getByTestId('chips');

        fireEvent(scroller, 'layout', {
            nativeEvent: { layout: { width: 300 } },
        });
        fireEvent(scroller, 'contentSizeChange', 900, 40);

        expect(screen.getByTestId('hscroll-fade-end', hidden)).toBeTruthy();
        expect(screen.queryByTestId('hscroll-fade-start', hidden)).toBeNull();
    });

    it('fades the leading edge once scrolled away from the start', () => {
        render(
            <HScroll testID="chips">
                <Text>Jazdy</Text>
            </HScroll>,
        );
        const scroller = screen.getByTestId('chips');

        fireEvent(scroller, 'layout', {
            nativeEvent: { layout: { width: 300 } },
        });
        fireEvent(scroller, 'contentSizeChange', 900, 40);
        fireEvent.scroll(scroller, {
            nativeEvent: { contentOffset: { x: 120 } },
        });

        expect(screen.getByTestId('hscroll-fade-start', hidden)).toBeTruthy();
    });
});
