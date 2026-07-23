import type { LessonDocumentationDueLevel } from '@/lib/lesson/documentation-schemas';

export function dueLevelLabel(level: LessonDocumentationDueLevel): string {
    if (level === 'manager_escalation') return 'Eskalowane';
    if (level === 'instructor_overdue') return 'Po terminie';
    return 'Do podpisania';
}
