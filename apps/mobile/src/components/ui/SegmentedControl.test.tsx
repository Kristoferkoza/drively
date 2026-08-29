import { fireEvent, render, screen } from '@testing-library/react-native';

import { SegmentedControl } from './SegmentedControl';

const LEVELS = [
    { value: 'none', label: 'Brak' },
    { value: 'view', label: 'Podgląd' },
    { value: 'manage', label: 'Zarządzanie' },
];

const noop = () => {};

describe('SegmentedControl', () => {
    it('renders every option', () => {
        render(
            <SegmentedControl options={LEVELS} value="view" onChange={noop} />,
        );
        for (const option of LEVELS) {
            expect(screen.getByText(option.label)).toBeTruthy();
        }
    });

    it('announces which one is selected', () => {
        render(
            <SegmentedControl options={LEVELS} value="view" onChange={noop} />,
        );
        expect(
            screen.getByLabelText('Podgląd').props.accessibilityState,
        ).toEqual(expect.objectContaining({ selected: true }));
        expect(screen.getByLabelText('Brak').props.accessibilityState).toEqual(
            expect.objectContaining({ selected: false }),
        );
    });

    it('reports the chosen value', () => {
        const onChange = jest.fn();
        render(
            <SegmentedControl
                options={LEVELS}
                value="view"
                onChange={onChange}
            />,
        );

        fireEvent.press(screen.getByLabelText('Zarządzanie'));

        expect(onChange).toHaveBeenCalledWith('manage');
    });

    it('gives every label the same type size', () => {
        // The old chip row shrank a long label to fit, so "Zarządzanie"
        // rendered smaller than "Brak" beside it. A segment wraps instead.
        render(
            <SegmentedControl options={LEVELS} value="view" onChange={noop} />,
        );
        for (const option of LEVELS) {
            const label = screen.getByText(option.label);
            expect(label.props.adjustsFontSizeToFit).toBeFalsy();
            expect(String(label.props.className)).toContain('text-caption');
        }
    });

    it('swallows the press when disabled', () => {
        const onChange = jest.fn();
        render(
            <SegmentedControl
                options={LEVELS}
                value="view"
                onChange={onChange}
                disabled
            />,
        );

        fireEvent.press(screen.getByLabelText('Zarządzanie'));

        expect(onChange).not.toHaveBeenCalled();
    });
});
