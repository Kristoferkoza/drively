'use server';

import { z } from 'zod';

import type { LessonAvailableSlotsResponse } from '@/lib/lesson/schemas';
import type { FormState } from '@/types/formState';

import { getSchoolLessonAvailableSlots } from '../../lib/api';

import type { LessonFormState } from './lesson-action-errors';
import {
    cancelLessonAction as cancelLesson,
    completeLessonAction as completeLesson,
    createLessonAction as createLesson,
    markLessonNoShowAction as markLessonNoShow,
    rescheduleLessonAction as rescheduleLesson,
} from './lesson-actions';

export async function createLessonAction(
    previousState: LessonFormState,
    formData: FormData,
): Promise<LessonFormState> {
    return createLesson(previousState, formData);
}

export async function rescheduleLessonAction(
    previousState: LessonFormState,
    formData: FormData,
): Promise<LessonFormState> {
    return rescheduleLesson(previousState, formData);
}

export async function cancelLessonAction(
    previousState: FormState,
    formData: FormData,
): Promise<FormState> {
    return cancelLesson(previousState, formData);
}

export async function completeLessonAction(
    schoolUuid: string,
    lessonUuid: string,
    completionNote = '',
): Promise<FormState> {
    return completeLesson(schoolUuid, lessonUuid, completionNote);
}

export async function markLessonNoShowAction(
    schoolUuid: string,
    lessonUuid: string,
    note = '',
): Promise<FormState> {
    return markLessonNoShow(schoolUuid, lessonUuid, note);
}

const lessonAvailableSlotsActionSchema = z.object({
    schoolUuid: z.uuid(),
    instructorUuid: z.uuid(),
    lessonDate: z.iso.date(),
    durationMinutes: z.coerce
        .number()
        .int()
        .min(30)
        .max(240),
});

interface LessonAvailableSlotsActionSuccess {
    success: true;
    data: LessonAvailableSlotsResponse;
}

interface LessonAvailableSlotsActionFailure {
    success: false;
    message: string;
}

type LessonAvailableSlotsActionResult =
    | LessonAvailableSlotsActionSuccess
    | LessonAvailableSlotsActionFailure;

const buildEmptySlotsResponse = (
    input: z.output<typeof lessonAvailableSlotsActionSchema>,
): LessonAvailableSlotsResponse => ({
    instructorUuid: input.instructorUuid,
    dateFrom: input.lessonDate,
    dateTo: input.lessonDate,
    durationMinutes: input.durationMinutes,
    stepMinutes: 30,
    days: [
        {
            date: input.lessonDate,
            weekday: 0,
            slots: [],
        },
    ],
});

export async function getLessonAvailableSlotsAction(
    input: unknown,
): Promise<LessonAvailableSlotsActionResult> {
    const parsed = lessonAvailableSlotsActionSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message: 'Wybierz instruktora, datę i długość jazdy.',
        };
    }

    try {
        const slots = await getSchoolLessonAvailableSlots(
            parsed.data.schoolUuid,
            {
                instructorUuid: parsed.data.instructorUuid,
                dateFrom: parsed.data.lessonDate,
                dateTo: parsed.data.lessonDate,
                durationMinutes: parsed.data.durationMinutes,
                stepMinutes: 30,
            },
        );

        return {
            success: true,
            data: slots ?? buildEmptySlotsResponse(parsed.data),
        };
    } catch (error) {
        console.error('getLessonAvailableSlotsAction failed', error);

        return {
            success: false,
            message: 'Nie udało się pobrać wolnych terminów.',
        };
    }
}
