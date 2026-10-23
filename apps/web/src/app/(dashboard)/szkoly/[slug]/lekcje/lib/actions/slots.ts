'use server';

import { z } from 'zod';

import type { SchoolAvailability } from '@/lib/availability';
import { getIsoWeekday } from '@/lib/lesson/available-slots';
import type { LessonAvailableSlotsResponse } from '@/lib/lesson/schemas';
import { schoolSlugSchema } from '@/lib/schemas/transforms';
import { getIsoDateRange } from '@/lib/time/iso-date';

import {
    getSchoolAvailability,
    getSchoolLessonAvailableSlots,
} from '../../../lib/api/school';
import { durationMinutesSchema } from '../schemas';

// The grid of start times the picker offers, also when the search finds nothing.
const SLOT_STEP_MINUTES = 30;

const lessonAvailableSlotsActionSchema = z
    .object({
        schoolSlug: schoolSlugSchema,
        instructorUuid: z.uuid(),
        lessonDate: z.iso.date(),
        dateTo: z.iso.date().optional(),
        durationMinutes: durationMinutesSchema,
        vehicleUuid: z.uuid().optional(),
        enrollmentUuid: z.uuid().optional(),
        drivingHourBalanceUuid: z.uuid().optional(),
    })
    .superRefine((input, ctx) => {
        if (input.enrollmentUuid && input.drivingHourBalanceUuid) {
            ctx.addIssue({
                code: 'custom',
                message: 'Wybierz kurs albo saldo godzin.',
                path: ['enrollmentUuid'],
            });
        }

        const dateTo = input.dateTo ?? input.lessonDate;
        const dates = getIsoDateRange(input.lessonDate, dateTo);

        if (dates.length === 0) {
            ctx.addIssue({
                code: 'custom',
                message: 'Nieprawidłowy zakres dat.',
                path: ['dateTo'],
            });
            return;
        }

        if (dates.length > 14) {
            ctx.addIssue({
                code: 'custom',
                message:
                    'Zakres wolnych terminów może mieć maksymalnie 14 dni.',
                path: ['dateTo'],
            });
        }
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
    LessonAvailableSlotsActionSuccess | LessonAvailableSlotsActionFailure;

const buildEmptySlotsResponse = (
    input: z.output<typeof lessonAvailableSlotsActionSchema>,
): LessonAvailableSlotsResponse => {
    const dateTo = input.dateTo ?? input.lessonDate;

    return {
        instructorUuid: input.instructorUuid,
        vehicleUuid: input.vehicleUuid ?? null,
        enrollmentUuid: input.enrollmentUuid ?? null,
        drivingHourBalanceUuid: input.drivingHourBalanceUuid ?? null,
        dateFrom: input.lessonDate,
        dateTo,
        durationMinutes: input.durationMinutes,
        stepMinutes: SLOT_STEP_MINUTES,
        days: getIsoDateRange(input.lessonDate, dateTo).map((date) => ({
            date,
            weekday: getIsoWeekday(date),
            slots: [],
            schoolClosed: false,
            closureNote: '',
            dailyLimitReached: false,
        })),
    };
};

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
            parsed.data.schoolSlug,
            {
                instructorUuid: parsed.data.instructorUuid,
                dateFrom: parsed.data.lessonDate,
                dateTo: parsed.data.dateTo ?? parsed.data.lessonDate,
                durationMinutes: parsed.data.durationMinutes,
                stepMinutes: SLOT_STEP_MINUTES,
                vehicleUuid: parsed.data.vehicleUuid,
                enrollmentUuid: parsed.data.enrollmentUuid,
                drivingHourBalanceUuid: parsed.data.drivingHourBalanceUuid,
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
            message:
                'Nie udało się pobrać wolnych terminów. Spróbuj ponownie za chwilę.',
        };
    }
}

export async function getSchoolHoursAction(
    schoolSlug: string,
): Promise<SchoolAvailability | null> {
    if (!schoolSlugSchema.safeParse(schoolSlug).success) {
        return null;
    }

    try {
        return await getSchoolAvailability(schoolSlug);
    } catch (error) {
        // Advisory only - never block the form on a failed hours fetch.
        console.error('getSchoolHoursAction failed', error);
        return null;
    }
}
