import { ApiError, apiFetch } from '@/lib/api/client';
import { firstApiMessage } from '@/lib/api/firstApiMessage';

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

export type CancellationCost = CourseLesson['cancellationCost'];

export interface LessonActionState {
    canMove: boolean;
    cost: CancellationCost;
}

// The window is the school's answer, carried on the event by the backend;
// nothing here counts hours to the start, which is how the three clients used
// to disagree exactly on the boundary.
export function lessonActionState(
    lesson: Pick<
        CourseLesson,
        'status' | 'canReschedule' | 'canCancel' | 'cancellationCost'
    >,
): LessonActionState | null {
    if (lesson.status !== 'scheduled' || !lesson.canCancel) return null;
    return { canMove: lesson.canReschedule, cost: lesson.cancellationCost };
}

export function lessonActionErrorMessage(cause: unknown): string {
    const fallback = 'Nie udało się zmienić tej jazdy. Spróbuj ponownie.';
    if (!(cause instanceof ApiError)) return fallback;
    return firstApiMessage(cause.data) ?? cause.message ?? fallback;
}
