import { formatDate, formatHourMinute } from '@/lib/formatters/date';
import type { DrivingLesson } from '@/lib/lesson/schemas';

// A dialog opened from the lesson actions menu rather than its own trigger: the
// menu closes on the choice, and closing the dialog hands focus back to "Akcje".
export interface MenuOpenedDialog {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCloseAutoFocus: (event: Event) => void;
}

/** The lesson an action closes, named the way the paper card names it. */
export const formatLessonActionSubject = (
    lesson: Pick<
        DrivingLesson,
        'studentName' | 'date' | 'startTime' | 'endTime'
    >,
): string =>
    `${lesson.studentName} · ${formatDate(lesson.date)} · ${formatHourMinute(lesson.startTime)}-${formatHourMinute(lesson.endTime)}`;
