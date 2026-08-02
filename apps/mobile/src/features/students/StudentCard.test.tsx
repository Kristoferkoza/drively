import { studentSchema } from '@/features/students/api';
import { renderWithProviders, screen } from '@/test';

import { StudentCard } from './StudentCard';

const makeStudent = (overrides: Record<string, unknown>) =>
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

describe('StudentCard', () => {
    it('shows the learner, course, practice progress and status', () => {
        renderWithProviders(<StudentCard student={makeStudent({})} />);

        expect(screen.getByText('Jan Kowalski')).toBeTruthy();
        expect(screen.getByText('kat. B · Kurs kat. B')).toBeTruthy();
        expect(screen.getByText('Jazdy: 12/30')).toBeTruthy();
        expect(screen.getByText('Aktywny')).toBeTruthy();
    });

    it('marks a suspended learner with the shared status label', () => {
        renderWithProviders(
            <StudentCard student={makeStudent({ status: 'SUSPENDED' })} />,
        );

        // Label parity with web lib/status/students.ts (L26-DS-07).
        expect(screen.getByText('Wstrzymany')).toBeTruthy();
    });
});
