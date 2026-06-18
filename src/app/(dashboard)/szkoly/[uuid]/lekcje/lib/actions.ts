'use server';

import type { FormState } from '@/types/formState';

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
