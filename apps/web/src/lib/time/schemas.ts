import { z } from 'zod';

import { WEEKDAYS } from './constants';
import {
    hasOverlapsInSortedRanges,
    isTimeHHmm,
    normalizeTimeHHmmInput,
    timeToMinutes,
} from './utils';

/**
 * Days of week (Zod enum).
 */
export const dayOfWeekSchema = z.enum(WEEKDAYS);

/**
 * Validate "HH:mm" without regex (security-friendly).
 */
export const timeHHmmSchema = z.preprocess(
    (value) =>
        typeof value === 'string' ? normalizeTimeHHmmInput(value) : value,
    z.string().refine(isTimeHHmm, {
        error: 'Invalid time. Expected format "HH:mm".',
    }),
);

/**
 * Single time range in a day (e.g. 09:00-13:00).
 */
export const timeRangeSchema = z
    .object({
        from: timeHHmmSchema,
        to: timeHHmmSchema,
    })
    .strict()
    .superRefine((val, ctx) => {
        if (timeToMinutes(val.from) >= timeToMinutes(val.to)) {
            ctx.addIssue({
                code: 'custom',
                path: ['to'],
                message: '"to" must be later than "from".',
            });
        }
    });

export type TimeRange = z.infer<typeof timeRangeSchema>;

/**
 * Availability for a single day:
 * - enabled=false => closed/unavailable day
 * - enabled=true => requires at least 1 time range
 * Also validates that ranges do not overlap.
 */
export const dayAvailabilitySchema = z
    .object({
        enabled: z.boolean().default(false),
        ranges: z.array(timeRangeSchema).default([]),
    })
    .strict()
    .superRefine((val, ctx) => {
        if (!val.enabled) return;

        if (val.ranges.length === 0) {
            ctx.addIssue({
                code: 'custom',
                path: ['ranges'],
                message: 'Add at least one time range for an enabled day.',
            });
            return;
        }

        // Validate no overlaps (sort by start time).
        const sorted = [...val.ranges].sort(
            (a, b) => timeToMinutes(a.from) - timeToMinutes(b.from),
        );

        if (
            hasOverlapsInSortedRanges(
                sorted,
                (r) => r.from,
                (r) => r.to,
            )
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['ranges'],
                message: 'Time ranges must not overlap.',
            });
        }
    });

export type DayAvailability = z.infer<typeof dayAvailabilitySchema>;

const hasOwn = (value: Record<string, unknown>, key: string): boolean =>
    Object.prototype.hasOwnProperty.call(value, key);

const isWeeklyAvailabilityInputKey = (key: string): boolean => {
    switch (key.toUpperCase()) {
        case 'MONDAY':
        case 'TUESDAY':
        case 'WEDNESDAY':
        case 'THURSDAY':
        case 'FRIDAY':
        case 'SATURDAY':
        case 'SUNDAY':
            return true;
        default:
            return false;
    }
};

const normalizeWeeklyAvailabilityInput = (value: unknown): unknown => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return value;
    }

    const record = value as Record<string, unknown>;

    if (!Object.keys(record).every(isWeeklyAvailabilityInputKey)) {
        return value;
    }

    return {
        MONDAY: hasOwn(record, 'MONDAY') ? record.MONDAY : record.monday,
        TUESDAY: hasOwn(record, 'TUESDAY') ? record.TUESDAY : record.tuesday,
        WEDNESDAY: hasOwn(record, 'WEDNESDAY')
            ? record.WEDNESDAY
            : record.wednesday,
        THURSDAY: hasOwn(record, 'THURSDAY')
            ? record.THURSDAY
            : record.thursday,
        FRIDAY: hasOwn(record, 'FRIDAY') ? record.FRIDAY : record.friday,
        SATURDAY: hasOwn(record, 'SATURDAY')
            ? record.SATURDAY
            : record.saturday,
        SUNDAY: hasOwn(record, 'SUNDAY') ? record.SUNDAY : record.sunday,
    };
};

const weeklyAvailabilityObjectSchema = z
    .object({
        MONDAY: dayAvailabilitySchema,
        TUESDAY: dayAvailabilitySchema,
        WEDNESDAY: dayAvailabilitySchema,
        THURSDAY: dayAvailabilitySchema,
        FRIDAY: dayAvailabilitySchema,
        SATURDAY: dayAvailabilitySchema,
        SUNDAY: dayAvailabilitySchema,
    })
    .strict();

/**
 * Weekly availability (reusable for instructors, school opening hours, contact hours, etc.).
 *
 * Raw Django responses are normalized by camelcaseKeys before Zod validation,
 * so uppercase enum-like day keys can arrive as lowercase keys here. The schema
 * accepts both forms and normalizes them to the frontend's stable uppercase shape.
 */
export const weeklyAvailabilitySchema = z.preprocess(
    normalizeWeeklyAvailabilityInput,
    weeklyAvailabilityObjectSchema,
);

export type WeeklyAvailability = z.infer<typeof weeklyAvailabilitySchema>;

/**
 * Default "closed all week" value (useful for initial form state).
 */
export const closedWeek: WeeklyAvailability = {
    MONDAY: { enabled: false, ranges: [] },
    TUESDAY: { enabled: false, ranges: [] },
    WEDNESDAY: { enabled: false, ranges: [] },
    THURSDAY: { enabled: false, ranges: [] },
    FRIDAY: { enabled: false, ranges: [] },
    SATURDAY: { enabled: false, ranges: [] },
    SUNDAY: { enabled: false, ranges: [] },
};
