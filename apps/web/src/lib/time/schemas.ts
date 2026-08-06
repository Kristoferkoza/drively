import { z } from 'zod';

import { safeGet } from '@/utils/safeGet';

import { WEEKDAYS } from './constants';
import {
    hasOverlapsInSortedRanges,
    isTimeHHmm,
    normalizeTimeHHmmInput,
    timeToMinutes,
} from './utils';

/** Accept "HH:mm", tolerating the spacing a user may type around it. */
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
const timeRangeSchema = z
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
const dayAvailabilitySchema = z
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

const isWeeklyAvailabilityInputKey = (key: string): boolean =>
    (WEEKDAYS as readonly string[]).includes(key.toUpperCase());

// `safeGet` answers null for a key that is not there, while plain property
// access answers undefined, and Zod tells the two apart: a missing day reads
// "required", a null one reads "expected object, received null". A partial week
// is exactly the payload that hits this, so absence has to stay undefined.
const readDay = (record: Record<string, unknown>, key: string): unknown =>
    Object.hasOwn(record, key) ? safeGet(record, key) : undefined;

const normalizeWeeklyAvailabilityInput = (value: unknown): unknown => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return value;
    }

    const record = value as Record<string, unknown>;

    // A key that is not a day means this is not a week. Hand the object back
    // untouched so `.strict()` rejects it under the name it arrived with,
    // instead of under one this function invented by upper-casing it.
    if (!Object.keys(record).every(isWeeklyAvailabilityInputKey)) {
        return value;
    }

    return Object.fromEntries(
        WEEKDAYS.map((day) => {
            // Presence decides, not truthiness: a day that arrived uppercase
            // wins even when its value is null, because falling through would
            // let a half-migrated payload quietly serve the other spelling.
            const key = Object.hasOwn(record, day) ? day : day.toLowerCase();

            return [day, readDay(record, key)];
        }),
    );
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
