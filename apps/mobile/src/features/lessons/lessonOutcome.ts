import { formatDateTime } from '@/lib/date';

import { type SchoolLesson } from './api';

export type LessonOutcome = {
    title: string;
    /** Who closed the lesson and when, e.g. "Adam Instruktor, 14.07.2026, 09:30". */
    byLine: string;
    /** The note left when closing; empty when nobody wrote one. */
    note: string;
};

/**
 * What happened to a lesson that is no longer open, or null while it still is.
 *
 * Three closed states leave three different traces in the payload (completion,
 * no-show, cancellation), and each is a separate reason a lesson is not going to
 * happen. Reading them here keeps the screen from branching on status twice.
 */
export function getLessonOutcome(lesson: SchoolLesson): LessonOutcome | null {
    if (lesson.status === 'completed') {
        return {
            title: 'Jazda zakończona',
            byLine: byLine(lesson.completedByName, lesson.completedAt),
            note: lesson.completionNote,
        };
    }

    if (lesson.status === 'no_show') {
        return {
            title: 'Nieobecność kursanta',
            byLine: byLine(lesson.noShowMarkedByName, lesson.noShowMarkedAt),
            note: lesson.noShowNote,
        };
    }

    if (lesson.status === 'cancelled') {
        // Cancellation records only the reason - the backend keeps no
        // cancelled_at/cancelled_by on the lesson payload, so an invented
        // by-line would be a guess.
        return {
            title: 'Jazda odwołana',
            byLine: '',
            note: lesson.cancellationReason,
        };
    }

    if (lesson.status === 'expired') {
        return {
            title: 'Propozycja wygasła',
            byLine: '',
            note: 'Kursant nie potwierdził terminu na czas.',
        };
    }

    return null;
}

function byLine(name: string, at: string | null): string {
    const when = at ? formatDateTime(at) : '';
    return [name, when].filter(Boolean).join(', ');
}
