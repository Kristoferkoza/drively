'use server';

import { createMutationAction, type ValidationResult } from '@/lib/actions';
import { createFieldGetter } from '@/lib/form';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import { createSchoolTheorySession, saveSchoolTheoryAttendance } from './api';
import {
    theorySessionFormSchema,
    type TheorySessionFormInput,
} from './schemas';

const getSessionInput = (
    formData: FormData,
): ValidationResult<TheorySessionFormInput> => {
    const getField = createFieldGetter(formData);
    const parsed = theorySessionFormSchema.safeParse({
        schoolSlug: getField('schoolSlug'),
        topic: getField('topic') ?? '',
        location: getField('location') ?? '',
        date: getField('date') ?? '',
        startTime: getField('startTime') ?? '',
        endTime: getField('endTime') ?? '',
        notes: getField('notes') ?? '',
        instructorUuid: getField('instructorUuid') ?? '',
        branchUuid: getField('branchUuid') ?? '',
    });

    if (!parsed.success) {
        const fieldErrors = new Map<string, string>();
        for (const issue of parsed.error.issues) {
            const key = issue.path[0];
            if (typeof key === 'string' && !fieldErrors.has(key)) {
                fieldErrors.set(key, issue.message);
            }
        }
        return {
            success: false,
            fieldErrors: Object.fromEntries(fieldErrors),
        };
    }

    return { success: true, data: parsed.data };
};

/**
 * Schedule one theory class (L26-TEO-01).
 *
 * The form collects a day plus two clock times because that is how a timetable
 * is written; they are combined into the timestamps the API stores. The local
 * time zone is the school's own, the panel has no other.
 */
export const createTheorySession = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: getSessionInput,
        mutate: (input: TheorySessionFormInput) =>
            createSchoolTheorySession(input.schoolSlug, {
                topic: input.topic,
                location: input.location,
                startsAt: `${input.date}T${input.startTime}`,
                endsAt: `${input.date}T${input.endTime}`,
                notes: input.notes ?? '',
                instructorUuid: input.instructorUuid || null,
                branchUuid: input.branchUuid || null,
            }),
        isSuccess: (result) => result.ok,
        revalidate: ({ input }) => [
            schoolRoutes.studentTheory.format({ schoolSlug: input.schoolSlug }),
        ],
        success: () => ({
            success: true,
            message: 'Zajęcia teoretyczne zostały zaplanowane.',
        }),
        failure: ({ result }) => ({
            success: false,
            message:
                result.message ??
                'Nie udało się zaplanować zajęć teoretycznych.',
        }),
        invalidMessage: 'Uzupełnij dane zajęć.',
        errorMessage: 'Nie udało się zaplanować zajęć teoretycznych.',
        logLabel: 'createTheorySession',
    });

    return mutation(_prev, formData);
};

/**
 * Save the attendance sheet of one class (L26-TEO-01).
 *
 * The whole sheet travels at once: attendance is taken by going down the list
 * in the room, and a per-row save would leave the register half-written when
 * the browser closes.
 */
export const saveTheoryAttendance = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const mutation = createMutationAction({
        parse: (
            data: FormData,
        ): ValidationResult<{
            schoolSlug: string;
            sessionUuid: string;
            entries: { enrollmentUuid: string; status: string; note: string }[];
        }> => {
            const getField = createFieldGetter(data);
            const schoolSlug = getField('schoolSlug');
            const sessionUuid = getField('sessionUuid');
            if (!schoolSlug || !sessionUuid) return { success: false };

            const entries = data
                .getAll('enrollmentUuid')
                .map((value) => String(value))
                .map((enrollmentUuid) => ({
                    enrollmentUuid,
                    status: String(
                        data.get(`status:${enrollmentUuid}`) ?? 'PRESENT',
                    ),
                    note: String(data.get(`note:${enrollmentUuid}`) ?? ''),
                }))
                .filter((entry) => entry.status !== 'UNMARKED');

            return {
                success: true,
                data: { schoolSlug, sessionUuid, entries },
            };
        },
        mutate: (input) =>
            saveSchoolTheoryAttendance(input.schoolSlug, input.sessionUuid, {
                entries: input.entries,
            }),
        isSuccess: (result) => result.ok,
        revalidate: ({ input }) => [
            schoolRoutes.studentTheory.format({ schoolSlug: input.schoolSlug }),
            schoolRoutes.studentTheorySession.format({
                schoolSlug: input.schoolSlug,
                sessionUuid: input.sessionUuid,
            }),
        ],
        success: () => ({
            success: true,
            message: 'Obecność została zapisana.',
        }),
        failure: ({ result }) => ({
            success: false,
            message: result.message ?? 'Nie udało się zapisać obecności.',
        }),
        invalidMessage: 'Nieprawidłowe dane obecności.',
        errorMessage: 'Nie udało się zapisać obecności.',
        logLabel: 'saveTheoryAttendance',
    });

    return mutation(_prev, formData);
};
