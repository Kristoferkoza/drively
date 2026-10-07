import type { LessonDocumentationDueLevel } from '@/lib/lesson/schemas/documentation';
import { safeGet } from '@/utils/safe-get';

const DUE_LEVEL_LABEL: Record<
    NonNullable<LessonDocumentationDueLevel>,
    string
> = {
    instructor_overdue: 'Po terminie',
    student_signature: 'Czeka na kursanta',
    manager_escalation: 'Eskalowane',
};

export function dueLevelLabel(level: LessonDocumentationDueLevel): string {
    if (level === null) return 'Do podpisania';
    return safeGet(DUE_LEVEL_LABEL, level) ?? 'Do podpisania';
}
