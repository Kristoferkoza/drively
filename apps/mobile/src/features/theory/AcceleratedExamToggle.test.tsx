import { fireEvent, render, screen } from '@testing-library/react-native';

import { AcceleratedExamToggle } from './AcceleratedExamToggle';

const ACCESS_HINT = 'Dostępne z pełnym dostępem od szkoły jazdy.';

describe('AcceleratedExamToggle', () => {
    it('lets a learner with access turn the mode on', () => {
        const onChange = jest.fn();
        render(
            <AcceleratedExamToggle
                value={false}
                canUseAcceleratedExam
                onChange={onChange}
            />,
        );

        fireEvent(
            screen.getByLabelText('Tryb przyspieszony'),
            'valueChange',
            true,
        );

        expect(onChange).toHaveBeenCalledWith(true);
    });

    it('stays off limits without full access', () => {
        render(
            <AcceleratedExamToggle
                value={false}
                canUseAcceleratedExam={false}
                onChange={jest.fn()}
            />,
        );

        expect(screen.getByLabelText('Tryb przyspieszony')).toBeDisabled();
    });

    it('explains the mode in a sheet without claiming it is the real exam', () => {
        render(
            <AcceleratedExamToggle
                value={false}
                canUseAcceleratedExam
                onChange={jest.fn()}
            />,
        );

        fireEvent.press(screen.getByLabelText('Czym jest tryb przyspieszony?'));

        expect(screen.getByText(/zaznaczysz od razu/)).toBeOnTheScreen();
        expect(screen.getByText(/nie odwzorowuje/)).toBeOnTheScreen();
        expect(screen.queryByText(ACCESS_HINT)).toBeNull();
    });

    it('says where access comes from when the mode is off limits', () => {
        render(
            <AcceleratedExamToggle
                value={false}
                canUseAcceleratedExam={false}
                onChange={jest.fn()}
            />,
        );

        fireEvent.press(screen.getByLabelText('Czym jest tryb przyspieszony?'));

        expect(screen.getByText(ACCESS_HINT)).toBeOnTheScreen();
    });
});
