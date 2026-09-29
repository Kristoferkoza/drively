'use server';

import { revalidatePath } from 'next/cache';

import { schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    mapDragRescheduleResponse,
    type DragRescheduleResult,
} from './drag-reschedule-result';

export interface DragRescheduleInput {
    schoolSlug: string;
    lessonUuid: string;
    startsAt: string;
    endsAt: string;
    requiresStudentConfirmation: boolean;
    extendAvailability: boolean;
}

// Outside `runMutationAction`, which answers with a `FormState`: dropping a
// lesson on a busy hour is a third answer, and the calendar offers to extend
// the availability only because this result can say so.
export const rescheduleLessonByDrag = async (
    input: DragRescheduleInput,
): Promise<DragRescheduleResult> => {
    const response = await api.patch(
        schoolsApiPaths.membershipLesson.format({
            schoolSlug: input.schoolSlug,
            lessonUuid: input.lessonUuid,
        }),
        {
            startsAt: input.startsAt,
            endsAt: input.endsAt,
            requiresStudentConfirmation: input.requiresStudentConfirmation,
            extendAvailability: input.extendAvailability,
        },
    );

    const body: unknown = await response.json().catch(() => null);
    const result = mapDragRescheduleResponse(response.ok, body);

    if (result.status === 'success') {
        revalidatePath(
            schoolRoutes.lessonCalendar.format({
                schoolSlug: input.schoolSlug,
            }),
        );
    }

    return result;
};
