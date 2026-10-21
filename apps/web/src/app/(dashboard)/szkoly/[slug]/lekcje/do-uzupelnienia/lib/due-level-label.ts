import type { LessonDocumentationDueLevel } from '@/lib/lesson/schemas/documentation';
import { safeGet } from '@/utils/safe-get';

const DUE_LEVEL_LABEL: Record<
    NonNullable<LessonDocumentationDueLevel>,
    string
> = {
    instructor_overdue: 'Po terminie',
    student_signature: 'Czeka na kursanta',
    manager_escalation: 'Eskalacja do kierownika',
};

export function dueLevelLabel(level: LessonDocumentationDueLevel): string {
    if (level === null) return 'Do podpisania';
    return safeGet(DUE_LEVEL_LABEL, level) ?? 'Do podpisania';
}

// The backlog filter; "overdue" is the backend's rule behind the lessons card's "po terminie".
export const DUE_LEVEL_FILTER_OPTIONS = [
    { value: 'overdue', label: 'Wszystkie po terminie' },
    {
        value: 'instructor_overdue',
        label: dueLevelLabel('instructor_overdue'),
    },
    {
        value: 'manager_escalation',
        label: dueLevelLabel('manager_escalation'),
    },
];
