import { z } from 'zod';

import { formatIsoDate, formatTime } from '@/lib/formatters/date';
import { toUtcDate } from '@/lib/time/iso-date';

const TIME_PART_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const normalizeTextValue = (value: unknown) =>
    value === null || value === undefined ? '' : value;

export const examDateSchema = z.preprocess(
    normalizeTextValue,
    z
        .string()
        .trim()
        .min(1, 'Podaj datę egzaminu.')
        .refine((value) => toUtcDate(value) !== null, {
            error: 'Podaj poprawną datę egzaminu.',
        }),
);

export const examTimeSchema = z.preprocess(
    normalizeTextValue,
    z
        .string()
        .trim()
        .min(1, 'Podaj godzinę egzaminu.')
        .regex(TIME_PART_PATTERN, 'Podaj poprawną godzinę egzaminu.'),
);

export const buildScheduledAt = (
    scheduledDate: string,
    scheduledTime: string,
): string => `${scheduledDate}T${scheduledTime}`;

// Zoned formatters rather than `Date.getTimezoneOffset()` keep the prefilled
// values identical on server and client, which avoids a hydration mismatch and a
// one to two hour shift when the server runs in UTC.
export const splitScheduledAtParts = (
    scheduledAt: Date | null | undefined,
): { scheduledDate: string; scheduledTime: string } => {
    if (!scheduledAt) return { scheduledDate: '', scheduledTime: '' };

    return {
        scheduledDate: formatIsoDate(scheduledAt),
        scheduledTime: formatTime(scheduledAt),
    };
};
