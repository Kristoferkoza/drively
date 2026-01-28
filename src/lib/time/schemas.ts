import { z } from 'zod';

import { safeGet } from '@/utils/safeGet';

import { WEEK_DAYS } from './constants';
import { hasOverlapsInSortedRanges, isTimeHHmm, timeToMinutes } from './utils';

/**
 * Days of week (Zod enum).
 */
export const dayOfWeekSchema = z.enum(WEEK_DAYS);

export type DayOfWeek = z.infer<typeof dayOfWeekSchema>;

/**
 * Validate "HH:mm" without regex (security-friendly).
 */
export const timeHHmmSchema = z
    .string()
    .trim()
    .refine(isTimeHHmm, { message: 'Invalid time. Expected format "HH:mm".' });

/**
 * Single time range in a day (e.g. 09:00–13:00).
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

/**
 * Weekly availability (reusable for instructors, school opening hours, contact hours, etc.).
 */
export const weeklyAvailabilitySchema = z
    .object({
        mon: dayAvailabilitySchema,
        tue: dayAvailabilitySchema,
        wed: dayAvailabilitySchema,
        thu: dayAvailabilitySchema,
        fri: dayAvailabilitySchema,
        sat: dayAvailabilitySchema,
        sun: dayAvailabilitySchema,
    })
    .strict();

export type WeeklyAvailability = z.infer<typeof weeklyAvailabilitySchema>;

/**
 * Default "closed all week" value (useful for initial form state).
 */
export const closedWeek: WeeklyAvailability = {
    mon: { enabled: false, ranges: [] },
    tue: { enabled: false, ranges: [] },
    wed: { enabled: false, ranges: [] },
    thu: { enabled: false, ranges: [] },
    fri: { enabled: false, ranges: [] },
    sat: { enabled: false, ranges: [] },
    sun: { enabled: false, ranges: [] },
};

/**
 * Safe helper to read a day's availability without direct obj[key] access.
 */
export const getDayAvailability = (week: WeeklyAvailability, day: DayOfWeek) =>
    safeGet(week, day);

/**
 * Example: iterate days safely (no direct dynamic indexing).
 */
export const listEnabledDays = (week: WeeklyAvailability) =>
    WEEK_DAYS.filter((d) => getDayAvailability(week, d)?.enabled ?? false);
