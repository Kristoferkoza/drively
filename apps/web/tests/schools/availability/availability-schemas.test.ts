import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    availabilityDateExceptionsFormSchema,
    availabilityWeeklyFormSchema,
} from '@/app/(dashboard)/szkoly/[slug]/lib/schemas/availability';

const DAYS = [
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
    'SUNDAY',
] as const;

// Builds a valid weekly payload (all days disabled) and applies an override so
// each test only has to describe the one day it cares about.
const buildWeekly = (override: Record<string, unknown> = {}) => ({
    schoolSlug: 'school-1',
    ...Object.fromEntries(DAYS.map((day) => [day, {}])),
    ...override,
});

const messagesOf = (result: {
    success: boolean;
    error?: { issues: { message: string }[] };
}) =>
    result.success
        ? []
        : (result.error?.issues.map((issue) => issue.message) ?? []);

describe('availabilityWeeklyFormSchema', () => {
    it('accepts a single enabled day with one valid range', () => {
        const result = availabilityWeeklyFormSchema.safeParse(
            buildWeekly({
                MONDAY: {
                    enabled: true,
                    ranges: [{ from: '08:00', to: '16:00' }],
                },
            }),
        );
        assert.equal(result.success, true);
    });

    it('requires at least one range when a day is enabled', () => {
        const result = availabilityWeeklyFormSchema.safeParse(
            buildWeekly({ MONDAY: { enabled: true, ranges: [] } }),
        );
        assert.equal(result.success, false);
        assert.ok(
            messagesOf(result).includes(
                'Dodaj przynajmniej jeden slot dostępności.',
            ),
        );
    });

    it('rejects a range whose time is not HH:mm', () => {
        const result = availabilityWeeklyFormSchema.safeParse(
            buildWeekly({
                MONDAY: {
                    enabled: true,
                    ranges: [{ from: '8:00', to: '16:00' }],
                },
            }),
        );
        assert.equal(result.success, false);
        assert.ok(
            messagesOf(result).includes('Podaj godzinę w formacie HH:mm.'),
        );
    });

    it('rejects a range where the end is not after the start', () => {
        const result = availabilityWeeklyFormSchema.safeParse(
            buildWeekly({
                MONDAY: {
                    enabled: true,
                    ranges: [{ from: '16:00', to: '08:00' }],
                },
            }),
        );
        assert.equal(result.success, false);
        assert.ok(
            messagesOf(result).includes(
                'Godzina końca musi być późniejsza niż godzina początku.',
            ),
        );
    });

    it('rejects overlapping ranges on the same day', () => {
        const result = availabilityWeeklyFormSchema.safeParse(
            buildWeekly({
                MONDAY: {
                    enabled: true,
                    ranges: [
                        { from: '08:00', to: '12:00' },
                        { from: '11:00', to: '14:00' },
                    ],
                },
            }),
        );
        assert.equal(result.success, false);
        assert.ok(
            messagesOf(result).includes(
                'Sloty dostępności nie mogą na siebie nachodzić.',
            ),
        );
    });

    it('allows adjacent (touching but non-overlapping) ranges', () => {
        const result = availabilityWeeklyFormSchema.safeParse(
            buildWeekly({
                MONDAY: {
                    enabled: true,
                    ranges: [
                        { from: '08:00', to: '12:00' },
                        { from: '12:00', to: '16:00' },
                    ],
                },
            }),
        );
        assert.equal(result.success, true);
    });

    it('ignores ranges on a disabled day', () => {
        const result = availabilityWeeklyFormSchema.safeParse(
            buildWeekly({
                MONDAY: {
                    enabled: false,
                    ranges: [{ from: 'not-a-time', to: 'nope' }],
                },
            }),
        );
        assert.equal(result.success, true);
    });

    it('requires the school uuid', () => {
        const payload = buildWeekly();
        delete (payload as Record<string, unknown>).schoolSlug;
        const result = availabilityWeeklyFormSchema.safeParse(payload);
        assert.equal(result.success, false);
    });
});

describe('availabilityDateExceptionsFormSchema', () => {
    it('accepts a valid exception', () => {
        const result = availabilityDateExceptionsFormSchema.safeParse({
            schoolSlug: 'school-1',
            exceptions: [{ date: '2026-07-10', from: '08:00', to: '10:00' }],
        });
        assert.equal(result.success, true);
    });

    it('defaults to an empty exceptions list', () => {
        const result = availabilityDateExceptionsFormSchema.safeParse({
            schoolSlug: 'school-1',
        });
        assert.equal(result.success, true);
    });

    it('rejects an exception where the end is not after the start', () => {
        const result = availabilityDateExceptionsFormSchema.safeParse({
            schoolSlug: 'school-1',
            exceptions: [{ date: '2026-07-10', from: '10:00', to: '08:00' }],
        });
        assert.equal(result.success, false);
        assert.ok(
            messagesOf(result).includes(
                'Godzina końca musi być późniejsza niż godzina początku.',
            ),
        );
    });

    it('requires a date on an exception', () => {
        const result = availabilityDateExceptionsFormSchema.safeParse({
            schoolSlug: 'school-1',
            exceptions: [{ date: '', from: '08:00', to: '10:00' }],
        });
        assert.equal(result.success, false);
        assert.ok(messagesOf(result).includes('Wybierz datę wyjątku.'));
    });
});
