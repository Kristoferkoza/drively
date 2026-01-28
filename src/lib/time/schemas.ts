import { z } from 'zod';

import { safeGet } from '@/utils/safeGet';

import { WEEKDAYS } from './constants';
import { hasOverlapsInSortedRanges, isTimeHHmm, timeToMinutes } from './utils';

/**
 * Days of week (Zod enum).
 */
export const dayOfWeekSchema = z.enum(WEEKDAYS);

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
        MONDAY: dayAvailabilitySchema,
        TUESDAY: dayAvailabilitySchema,
        WEDNESDAY: dayAvailabilitySchema,
        THURSDAY: dayAvailabilitySchema,
        FRIDAY: dayAvailabilitySchema,
        SATURDAY: dayAvailabilitySchema,
        SUNDAY: dayAvailabilitySchema,
    })
    .strict();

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

/**
 * Safe helper to read a day's availability without direct obj[key] access.
 */
export const getDayAvailability = (week: WeeklyAvailability, day: DayOfWeek) =>
    safeGet(week, day);

/**
 * Example: iterate days safely (no direct dynamic indexing).
 */
export const listEnabledDays = (week: WeeklyAvailability) =>
    WEEKDAYS.filter((day) => getDayAvailability(week, day)?.enabled ?? false);
