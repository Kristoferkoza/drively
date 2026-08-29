import { fireEvent, render, screen } from '@testing-library/react-native';

import { Tabs } from './Tabs';

const GROUPS = [
    { value: 'lessons', label: 'Jazdy' },
    { value: 'docs', label: 'Dokumentacja jazd' },
    { value: 'students', label: 'Kursanci' },
];

const noop = () => {};

describe('Tabs', () => {
    it('renders every tab', () => {
        render(<Tabs options={GROUPS} value="lessons" onChange={noop} />);
        for (const group of GROUPS) {
            expect(screen.getByText(group.label)).toBeTruthy();
        }
    });

    it('announces the tab role and which one is selected', () => {
        // A chip row announced itself as buttons, which is why it did not read
        // as navigation to anything, screen reader included.
        render(<Tabs options={GROUPS} value="lessons" onChange={noop} />);

        const active = screen.getByLabelText('Jazdy');
        expect(active.props.accessibilityRole).toBe('tab');
        expect(active.props.accessibilityState).toEqual(
            expect.objectContaining({ selected: true }),
        );
        expect(
            screen.getByLabelText('Kursanci').props.accessibilityState,
        ).toEqual(expect.objectContaining({ selected: false }));
    });

    it('reports the chosen tab', () => {
        const onChange = jest.fn();
        render(<Tabs options={GROUPS} value="lessons" onChange={onChange} />);

        fireEvent.press(screen.getByLabelText('Kursanci'));

        expect(onChange).toHaveBeenCalledWith('students');
    });

    it('underlines the active tab rather than filling it', () => {
        render(<Tabs options={GROUPS} value="lessons" onChange={noop} />);

        const active = String(
            screen.getByLabelText('Jazdy').props.className ?? '',
        );
        expect(active).toContain('border-primary');
        expect(active).not.toContain('bg-primary');
    });
});
