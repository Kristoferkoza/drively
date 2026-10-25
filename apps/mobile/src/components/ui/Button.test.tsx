import { fireEvent, render, screen } from '@testing-library/react-native';

import { feedback } from '@/theme/haptics';

import { Button } from './Button';

jest.mock('@/theme/haptics', () => ({ feedback: jest.fn() }));
const mockedFeedback = feedback as jest.MockedFunction<typeof feedback>;

beforeEach(() => mockedFeedback.mockClear());

describe('Button', () => {
    it('still calls onPress', () => {
        const onPress = jest.fn();
        render(<Button onPress={onPress}>Zapłać</Button>);

        fireEvent.press(screen.getByRole('button'));

        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('stays silent by default', () => {
        render(<Button onPress={() => {}}>Zapłać</Button>);

        fireEvent.press(screen.getByRole('button'));

        expect(mockedFeedback).not.toHaveBeenCalled();
    });

    it('can be told which feedback the action deserves', () => {
        render(
            <Button haptic="confirm" onPress={() => {}}>
                Potwierdź
            </Button>,
        );

        fireEvent.press(screen.getByRole('button'));

        expect(mockedFeedback).toHaveBeenCalledWith('confirm');
    });

    it('can be silenced', () => {
        render(
            <Button haptic={false} onPress={() => {}}>
                Zapłać
            </Button>,
        );

        fireEvent.press(screen.getByRole('button'));

        expect(mockedFeedback).not.toHaveBeenCalled();
    });

    it('keeps its name while loading and after, not only the busy state', () => {
        const { rerender } = render(<Button loading>Zaloguj się</Button>);

        expect(
            screen.getByRole('button', { name: 'Zaloguj się', busy: true }),
        ).toBeTruthy();

        rerender(<Button>Zaloguj się</Button>);

        expect(
            screen.getByRole('button', { name: 'Zaloguj się', busy: false }),
        ).toHaveProp('accessibilityLabel', 'Zaloguj się');
    });

    it('stays silent when disabled', () => {
        const onPress = jest.fn();
        render(
            <Button disabled onPress={onPress}>
                Zapłać
            </Button>,
        );

        fireEvent.press(screen.getByRole('button'));

        expect(onPress).not.toHaveBeenCalled();
        expect(mockedFeedback).not.toHaveBeenCalled();
    });
});
