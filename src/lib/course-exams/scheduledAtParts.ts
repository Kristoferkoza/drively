import { z } from 'zod';

import { formatIsoDate, formatTime } from '@/lib/formatters/date';

const DATE_PART_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PART_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const normalizeOptionalTextValue = (value: unknown) =>
    value === null || value === undefined ? '' : value;

const isDatePartValid = (value: string): boolean => {
    if (!DATE_PART_PATTERN.test(value)) return false;

    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    return (
        date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day
    );
};

export const optionalExamDateSchema = z.preprocess(
    normalizeOptionalTextValue,
    z
        .string()
        .trim()
        .refine((value) => value === '' || isDatePartValid(value), {
            error: 'Podaj poprawną datę egzaminu.',
        }),
);

export const optionalExamTimeSchema = z.preprocess(
    normalizeOptionalTextValue,
    z
        .string()
        .trim()
        .refine((value) => value === '' || TIME_PART_PATTERN.test(value), {
            error: 'Podaj poprawną godzinę egzaminu.',
        }),
);

export const addScheduledAtPartIssues = (
    value: { scheduledDate: string; scheduledTime: string },
    ctx: z.RefinementCtx,
) => {
    if (value.scheduledDate && !value.scheduledTime) {
        ctx.addIssue({
            code: 'custom',
            path: ['scheduledTime'],
            message: 'Podaj godzinę egzaminu.',
        });
    }

    if (!value.scheduledDate && value.scheduledTime) {
        ctx.addIssue({
            code: 'custom',
            path: ['scheduledDate'],
            message: 'Podaj datę egzaminu.',
        });
    }
};

export const buildScheduledAt = (
    scheduledDate: string,
    scheduledTime: string,
): string =>
    scheduledDate && scheduledTime ? `${scheduledDate}T${scheduledTime}` : '';

/**
 * Split a scheduled-at instant into form date/time parts in the school's
 * timezone (Europe/Warsaw). The inverse of {@link buildScheduledAt}.
 *
 * Using the zoned formatters — instead of `Date.getTimezoneOffset()` — keeps
 * the prefilled values identical on the server and the client, avoiding a
 * hydration mismatch and a 1–2h shift when the server runs in UTC.
 */
export const splitScheduledAtParts = (
    scheduledAt: Date | null | undefined,
): { scheduledDate: string; scheduledTime: string } => {
    if (!scheduledAt) return { scheduledDate: '', scheduledTime: '' };

    return {
        scheduledDate: formatIsoDate(scheduledAt),
        scheduledTime: formatTime(scheduledAt),
    };
};
