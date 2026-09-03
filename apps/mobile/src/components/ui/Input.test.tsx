import { fireEvent, render, screen } from '@testing-library/react-native';

import { Input } from './Input';

describe('Input', () => {
    it('renders a plain field with no reveal toggle when not a password', () => {
        render(<Input placeholder="jan@przyklad.pl" />);

        expect(screen.queryByLabelText('Pokaż hasło')).toBeNull();
    });

    it('hides a password field by default', () => {
        render(<Input secureTextEntry placeholder="Twoje hasło" />);

        expect(
            screen.getByPlaceholderText('Twoje hasło').props.secureTextEntry,
        ).toBe(true);
    });

    it('reveals and hides the password on toggle', () => {
        render(<Input secureTextEntry placeholder="Twoje hasło" />);

        fireEvent.press(screen.getByLabelText('Pokaż hasło'));
        expect(
            screen.getByPlaceholderText('Twoje hasło').props.secureTextEntry,
        ).toBe(false);

        fireEvent.press(screen.getByLabelText('Ukryj hasło'));
        expect(
            screen.getByPlaceholderText('Twoje hasło').props.secureTextEntry,
        ).toBe(true);
    });
});
