import { Text as RNText } from 'react-native';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { QueryState } from './QueryState';

// QueryState is provider-free (pure UI), so render it bare — no need for the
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
