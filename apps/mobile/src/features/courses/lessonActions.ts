import { ApiError, apiFetch } from '@/lib/api/client';
import { firstApiMessage } from '@/lib/api/errorMessage';
import { warsawWallClockToInstant } from '@/lib/date';

import { type CourseLesson } from './api';

export function respondToProposal(
    courseUuid: string,
    lessonUuid: string,
    accepted: boolean,
): Promise<unknown> {
    return apiFetch(
        `/api/v1/schools/my-courses/${courseUuid}/lessons/${lessonUuid}/response/`,
        { method: 'PATCH', body: { accepted } },
    );
}

export function cancelLesson(
    courseUuid: string,
    lessonUuid: string,
    reason: string,
): Promise<unknown> {
    return apiFetch(
        `/api/v1/schools/my-courses/${courseUuid}/lessons/${lessonUuid}/cancel/`,
        { method: 'POST', body: { reason } },
    );
}

export function rescheduleLesson(
    courseUuid: string,
    lessonUuid: string,
    bookableSlotUuid: string,
): Promise<unknown> {
    return apiFetch(
        `/api/v1/schools/my-courses/${courseUuid}/lessons/${lessonUuid}/reschedule/`,
        { method: 'POST', body: { bookableSlotUuid } },
    );
}

/**
 * Hours until a lesson starts, or null when the time cannot be read.
 *
 * Built from the parts the calendar sends (`YYYY-MM-DD` plus `HH:MM`, already
 * localised by the backend to Europe/Warsaw) rather than from a timestamp,
 * because those are the fields the payload actually carries. The parts are
 * anchored to Warsaw, not to the device clock: on a phone set to another zone
 * `new Date(y, m, d, h, min)` would mis-time the window by the whole offset.
 */
export function hoursUntil(
    lesson: Pick<CourseLesson, 'date' | 'startTime'>,
    now: Date,
): number | null {
    const [year, month, day] = lesson.date.split('-').map(Number);
    const [hour, minute] = lesson.startTime.split(':').map(Number);
    if (
        [year, month, day, hour, minute].some((part) => !Number.isFinite(part))
    ) {
        return null;
    }

    const startsAtMs = warsawWallClockToInstant(year, month, day, hour, minute);
    return (startsAtMs - now.getTime()) / 3_600_000;
}

/**
 * What cancelling this lesson costs the learner right now.
 *
 * Inside the school's policy window the practice hours are forfeited, counted
 * like a no-show. That is the whole reason the confirmation exists, so the
 * answer has to be computed before asking, not discovered afterwards. When the
 * start time cannot be read we assume the costly branch: warning about a loss
 * that does not happen is a smaller harm than staying silent about one that does.
 */
export function cancellationCost(
    lesson: Pick<CourseLesson, 'date' | 'startTime'>,
    policyHours: number,
    now: Date,
): 'free' | 'hours-forfeited' {
    const remaining = hoursUntil(lesson, now);
    if (remaining === null) return 'hours-forfeited';
    return remaining > policyHours ? 'free' : 'hours-forfeited';
}

/** Whether the school still allows the learner to move this lesson themselves. */
export function canRescheduleNow(
    lesson: Pick<CourseLesson, 'date' | 'startTime' | 'status'>,
    policyHours: number,
    now: Date,
): boolean {
    if (lesson.status !== 'scheduled') return false;
    const remaining = hoursUntil(lesson, now);
    return remaining !== null && remaining > policyHours;
}

export function lessonActionErrorMessage(cause: unknown): string {
    const fallback = 'Nie udało się zmienić tej jazdy. Spróbuj ponownie.';
    if (!(cause instanceof ApiError)) return fallback;
    return firstApiMessage(cause.data) ?? cause.message ?? fallback;
}
