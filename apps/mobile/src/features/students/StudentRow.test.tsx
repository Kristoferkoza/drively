import { studentSchema } from '@/features/students/api';
import { fireEvent, renderWithProviders, screen } from '@/test';

import { StudentRow } from './StudentRow';

const makeStudent = (overrides: Record<string, unknown> = {}) =>
    studentSchema.parse({
        uuid: 'e-1',
        fullName: 'Jan Kowalski',
        category: 'B',
        courseLabel: 'Kurs kat. B',
        status: 'ACTIVE',
        nextLessonAt: null,
        progress: { practice: { done: '12.00', required: '30.00' } },
        ...overrides,
    });

describe('StudentRow', () => {
    it('shows the learner, course and practice progress', () => {
        renderWithProviders(
            <StudentRow student={makeStudent()} onPress={jest.fn()} />,
        );

        expect(screen.getByText('Jan Kowalski')).toBeTruthy();
        expect(screen.getByText('kat. B · Kurs kat. B')).toBeTruthy();
        expect(screen.getByText('12/30')).toBeTruthy();
    });

    it('marks a suspended learner with the shared status label', () => {
        renderWithProviders(
            <StudentRow
                student={makeStudent({ status: 'SUSPENDED' })}
                onPress={jest.fn()}
            />,
        );

        // Label parity with web lib/status/students.ts (L26-DS-07).
        expect(screen.getByText('Wstrzymany')).toBeTruthy();
    });

    it('marks a finished learner as well', () => {
        renderWithProviders(
            <StudentRow
                student={makeStudent({ status: 'INACTIVE' })}
                onPress={jest.fn()}
            />,
        );

        expect(screen.getByText('Zakończony')).toBeTruthy();
    });

    it('leaves an active learner unbadged and still names the status', () => {
        renderWithProviders(
            <StudentRow student={makeStudent()} onPress={jest.fn()} />,
        );

        // Most of a roster is active, so the badge marks the exception. The
        // status is not lost with it: a reader who cannot see the whole list
        // cannot read "aktywny" out of a missing badge.
        expect(screen.queryByText('Aktywny')).toBeNull();
        expect(
            screen.getByLabelText(
                'Kursant Jan Kowalski. Aktywny. kat. B · Kurs kat. B. jazdy 12 z 30',
            ),
        ).toBeTruthy();
    });

    it('drops the badge while the roster is narrowed to one status', () => {
        renderWithProviders(
            <StudentRow
                student={makeStudent({ status: 'SUSPENDED' })}
                markStatus={false}
                onPress={jest.fn()}
            />,
        );

        expect(screen.queryByText('Wstrzymany')).toBeNull();
    });

    it('opens the learner from anywhere on the row', () => {
        const onPress = jest.fn();
        renderWithProviders(
            <StudentRow student={makeStudent()} onPress={onPress} />,
        );

        fireEvent.press(screen.getByRole('button'));

        expect(onPress).toHaveBeenCalledTimes(1);
    });
});
