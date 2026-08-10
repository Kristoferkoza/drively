import { Text as RNText } from 'react-native';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { QueryState } from './QueryState';

// QueryState is provider-free (pure UI), so render it bare, no need for the
// app provider stack, and it avoids the SessionProvider async-effect noise.

function Child() {
    return <RNText>zawartość</RNText>;
}

describe('QueryState', () => {
    it('renders children when not loading and not error', () => {
        render(
            <QueryState isLoading={false} isError={false}>
                <Child />
            </QueryState>,
        );

        expect(screen.getByText('zawartość')).toBeTruthy();
    });

    it('hides children while loading', () => {
        render(
            <QueryState isLoading isError={false}>
                <Child />
            </QueryState>,
        );

        expect(screen.queryByText('zawartość')).toBeNull();
    });

    // The spinner stays the default on purpose: a screen gets the skeleton only
    // once somebody has decided which shape its content is.
    it('keeps the spinner when no skeleton shape is given', () => {
        render(
            <QueryState isLoading isError={false}>
                <Child />
            </QueryState>,
        );

        expect(screen.queryByTestId('skeleton')).toBeNull();
        expect(screen.getByLabelText('Wczytuję dane')).toBeTruthy();
    });

    it('shows placeholder blocks in the shape the screen asked for', () => {
        render(
            <QueryState
                isLoading
                isError={false}
                skeleton="list"
                loadingLabel="Wczytuję kursy"
            >
                <Child />
            </QueryState>,
        );

        expect(screen.queryByText('zawartość')).toBeNull();
        expect(screen.getByLabelText('Wczytuję kursy')).toBeTruthy();
    });

    // The blocks carry no meaning, so the wait has to be named in text. Without
    // this the screen reader would hear nothing at all while the screen loads.
    it('names the wait even though the blocks are hidden from the reader', () => {
        render(
            <QueryState
                isLoading
                isError={false}
                skeleton="detail"
                loadingLabel="Wczytuję kartę kursanta"
            >
                <Child />
            </QueryState>,
        );

        const status = screen.getByLabelText('Wczytuję kartę kursanta');
        expect(status.props.accessibilityRole).toBe('progressbar');
    });

    it('shows the error message and calls onRetry', () => {
        const onRetry = jest.fn();
        render(
            <QueryState
                isLoading={false}
                isError
                onRetry={onRetry}
                errorText="Nie udało się wczytać."
            >
                <Child />
            </QueryState>,
        );

        expect(screen.queryByText('zawartość')).toBeNull();
        expect(screen.getByText('Nie udało się wczytać.')).toBeTruthy();

        fireEvent.press(screen.getByText('Spróbuj ponownie'));
        expect(onRetry).toHaveBeenCalledTimes(1);
    });
});
