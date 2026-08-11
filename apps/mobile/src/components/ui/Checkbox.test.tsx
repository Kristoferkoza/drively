import { Linking } from 'react-native';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { Checkbox } from './Checkbox';

const noop = () => {};

describe('Checkbox', () => {
    it('toggles on a press anywhere in the row', () => {
        const onChange = jest.fn();
        render(
            <Checkbox
                label="Akceptuję regulamin"
                checked={false}
                onChange={onChange}
            />,
        );

        fireEvent.press(screen.getByRole('checkbox'));

        expect(onChange).toHaveBeenCalledWith(true);
    });

    it('opens the document instead of toggling', () => {
        const openURL = jest
            .spyOn(Linking, 'openURL')
            .mockResolvedValue(undefined);
        const onChange = jest.fn();
        render(
            <Checkbox
                label="Akceptuję regulamin"
                checked={false}
                onChange={onChange}
                document={{
                    label: 'Przeczytaj regulamin',
                    url: 'https://example.test/regulamin',
                }}
            />,
        );

        fireEvent.press(screen.getByRole('link'));

        expect(openURL).toHaveBeenCalledWith('https://example.test/regulamin');
        // A consent must not be given by somebody reaching for the document.
        expect(onChange).not.toHaveBeenCalled();
        openURL.mockRestore();
    });

    it('renders no link when there is no document', () => {
        render(
            <Checkbox
                label="Potwierdzam poprawność danych"
                checked={false}
                onChange={noop}
            />,
        );

        expect(screen.queryByRole('link')).toBeNull();
    });
});
