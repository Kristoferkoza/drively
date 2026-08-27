import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { drivingLessonTopicSchema } from '@/lib/lesson/schemas';
import { schoolSlugSchema } from '@/lib/schemas/transforms';
import { normalizeTimeHHmmInput } from '@/lib/time';

export const cancelLessonSchema = z.object({
    schoolSlug: schoolSlugSchema,
    lessonUuid: z.uuid(),
    reason: z
        .string()
        .trim()
        .min(5, { error: 'Podaj powód odwołania lekcji.' })
        .max(255, { error: 'Powód może mieć maksymalnie 255 znaków.' }),
});

export const completeLessonSchema = z.object({
    schoolSlug: schoolSlugSchema,
    lessonUuid: z.uuid(),
    completionNote: z
        .string()
        .trim()
        .max(1200, { error: 'Notatka może mieć maksymalnie 1200 znaków.' })
        .default(''),
});

export const noShowLessonSchema = z.object({
    schoolSlug: schoolSlugSchema,
    lessonUuid: z.uuid(),
    note: z
        .string()
        .trim()
        .max(1200, { error: 'Notatka może mieć maksymalnie 1200 znaków.' })
        .default(''),
});

const timeInputSchema = z.preprocess(
    (value) =>
        typeof value === 'string' ? normalizeTimeHHmmInput(value) : value,
    z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, {
        error: 'Podaj poprawną godzinę rozpoczęcia.',
    }),
);

const lessonDateSchema = z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, {
        error: 'Wybierz poprawną datę lekcji.',
    });

const durationMinutesSchema = z.coerce
    .number()
    .int({ error: 'Długość jazdy musi być pełną liczbą minut.' })
    .min(30, { error: 'Jazda musi trwać przynajmniej 30 minut.' })
    .max(240, { error: 'Jazda może trwać maksymalnie 240 minut.' });

const booleanFormSchema = z.preprocess(
    (value) => value === true || value === 'true',
    z.boolean(),
);

const padTimePart = (value: number): string =>
    value.toString().padStart(2, '0');

interface LessonDateTimeInput {
    lessonDate: string;
    startTime: string;
    durationMinutes: number;
}

export const buildLessonDateTimeRange = ({
    lessonDate,
    startTime,
    durationMinutes,
}: LessonDateTimeInput) => {
    const [hourRaw, minuteRaw] = startTime.split(':');
    const startHour = Number(hourRaw);
    const startMinute = Number(minuteRaw);

    if (!Number.isFinite(startHour) || !Number.isFinite(startMinute)) {
        return null;
    }

    const startTotalMinutes = startHour * 60 + startMinute;
    const endTotalMinutes = startTotalMinutes + durationMinutes;
    if (endTotalMinutes >= 24 * 60) return null;

    const endHour = Math.floor(endTotalMinutes / 60);
    const endMinute = endTotalMinutes % 60;

    return {
        startsAt: `${lessonDate}T${padTimePart(startHour)}:${padTimePart(startMinute)}:00`,
        endsAt: `${lessonDate}T${padTimePart(endHour)}:${padTimePart(endMinute)}:00`,
    };
};

export const lessonScheduleSchema = z
    .object({
        schoolSlug: schoolSlugSchema,
        lessonUuid: z.uuid().optional(),
        lessonSourceKey: z
            .string()
            .trim()
            .min(1, { error: 'Wybierz kursanta albo saldo godzin.' }),
        instructorUuid: z.uuid({ error: 'Wybierz instruktora.' }),
        vehicleUuid: z.uuid({ error: 'Wybierz pojazd.' }),
        category: licenseCategoryCodeSchema,
        lessonDate: lessonDateSchema,
        startTime: timeInputSchema,
        durationMinutes: durationMinutesSchema,
        topic: drivingLessonTopicSchema,
        startLocation: z
            .string()
            .trim()
            .max(255, {
                error: 'Lokalizacja startu może mieć maksymalnie 255 znaków.',
            })
            .default(''),
        startLocationNote: z
            .string()
            .trim()
            .max(1200, {
                error: 'Notatka lokalizacji może mieć maksymalnie 1200 znaków.',
            })
            .default(''),
        requiresStudentConfirmation: booleanFormSchema,
        // QA-WEB-001: set once the office confirms the "add a one-off
        // availability and proceed anyway" recovery the calendar's
        // drag-to-reschedule flow already offers.
        extendAvailability: booleanFormSchema,
    })
    .superRefine((value, ctx) => {
        if (buildLessonDateTimeRange(value)) return;

        ctx.addIssue({
            code: 'custom',
            path: ['durationMinutes'],
            message: 'Lekcja musi zakończyć się tego samego dnia.',
        });
    });

export type CancelLessonInput = z.output<typeof cancelLessonSchema>;
export type LessonScheduleFormInput = z.input<typeof lessonScheduleSchema>;
export type LessonScheduleFormData = z.output<typeof lessonScheduleSchema>;

// QA-WEB-010: recording a lesson that already happened. A separate schema
// rather than a variant of `lessonScheduleSchema` - it has no
// `requiresStudentConfirmation` (a lesson that already happened is never a
// pending proposal) and no `lessonUuid` (it only ever creates a lesson, never
// edits one), and adds `completionNote` because the backend creates and
// completes the lesson in the same request.
export const backdatedLessonScheduleSchema = z
    .object({
        schoolSlug: schoolSlugSchema,
        lessonSourceKey: z
            .string()
            .trim()
            .min(1, { error: 'Wybierz kursanta albo saldo godzin.' }),
        instructorUuid: z.uuid({ error: 'Wybierz instruktora.' }),
        vehicleUuid: z.uuid({ error: 'Wybierz pojazd.' }),
        category: licenseCategoryCodeSchema,
        lessonDate: lessonDateSchema,
        startTime: timeInputSchema,
        durationMinutes: durationMinutesSchema,
        topic: drivingLessonTopicSchema,
        startLocation: z
            .string()
            .trim()
            .max(255, {
                error: 'Lokalizacja startu może mieć maksymalnie 255 znaków.',
            })
            .default(''),
        startLocationNote: z
            .string()
            .trim()
            .max(1200, {
                error: 'Notatka lokalizacji może mieć maksymalnie 1200 znaków.',
            })
            .default(''),
        completionNote: z
            .string()
            .trim()
            .max(1200, { error: 'Notatka może mieć maksymalnie 1200 znaków.' })
            .default(''),
        // QA-WEB-001: the same recovery for a slot outside the instructor's
        // declared availability, reused unchanged for a backdated entry.
        extendAvailability: booleanFormSchema,
    })
    .superRefine((value, ctx) => {
        if (buildLessonDateTimeRange(value)) return;

        ctx.addIssue({
            code: 'custom',
            path: ['durationMinutes'],
            message: 'Lekcja musi zakończyć się tego samego dnia.',
        });
    });

export type BackdatedLessonScheduleFormInput = z.input<
    typeof backdatedLessonScheduleSchema
>;
export type BackdatedLessonScheduleFormData = z.output<
    typeof backdatedLessonScheduleSchema
>;
