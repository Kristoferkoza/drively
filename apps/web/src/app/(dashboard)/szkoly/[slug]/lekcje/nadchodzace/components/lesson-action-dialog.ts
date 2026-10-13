import {
    formatDate,
    formatHourMinute,
    type DateInput,
} from '@/lib/formatters/date';

// A dialog opened from the lesson actions menu rather than its own trigger: the
// menu closes on the choice, and closing the dialog hands focus back to "Akcje".
export interface MenuOpenedDialog {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCloseAutoFocus: (event: Event) => void;
}

/** The lesson an action closes, named the way the paper card names it. */
// A lesson from the list or an event from the calendar: both name the same moment.
export interface LessonActionSubject {
    studentName: string;
    date: DateInput;
    startTime: string;
    endTime: string;
}

export const formatLessonActionSubject = (
    lesson: LessonActionSubject,
): string =>
    `${lesson.studentName} · ${formatDate(lesson.date)} · ${formatHourMinute(lesson.startTime)}-${formatHourMinute(lesson.endTime)}`;
