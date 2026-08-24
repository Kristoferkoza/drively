import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { AvailabilityDateException } from '@/lib/availability';
import { getSchoolHoursWarning } from '@/lib/availability';
import type { WeeklyAvailability } from '@/lib/time';

const EMPTY_DAY = { enabled: false, ranges: [] };

const weeklyWith = (
    overrides: Partial<WeeklyAvailability>,
): WeeklyAvailability => ({
    MONDAY: EMPTY_DAY,
    TUESDAY: EMPTY_DAY,
    WEDNESDAY: EMPTY_DAY,
    THURSDAY: EMPTY_DAY,
    FRIDAY: EMPTY_DAY,
    SATURDAY: EMPTY_DAY,
    SUNDAY: EMPTY_DAY,
    ...overrides,
});

// 2026-07-06 is a Monday.
const MONDAY = '2026-07-06';
const openMonday = weeklyWith({
    MONDAY: { enabled: true, ranges: [{ from: '08:00', to: '18:00' }] },
});

const exception = (
    overrides: Partial<AvailabilityDateException>,
): AvailabilityDateException => ({
    date: new Date('2026-07-06'),
    from: '08:00',
    to: '18:00',
    isAvailable: true,
    note: '',
    ...overrides,
});

describe('getSchoolHoursWarning', () => {
    it('returns null when the lesson is inside weekly hours', () => {
        assert.equal(
            getSchoolHoursWarning({
                weekly: openMonday,
                exceptions: [],
                date: MONDAY,
                startTime: '10:00',
                durationMinutes: 90,
            }),
            null,
        );
    });

    it('warns outside_hours when after closing time', () => {
        assert.deepEqual(
            getSchoolHoursWarning({
                weekly: openMonday,
                exceptions: [],
                date: MONDAY,
                startTime: '19:00',
                durationMinutes: 60,
            }),
            { kind: 'outside_hours' },
        );
    });

    it('warns closed_day when the weekday has no hours and no exceptions', () => {
        assert.deepEqual(
            getSchoolHoursWarning({
                weekly: weeklyWith({}),
                exceptions: [],
                date: MONDAY,
                startTime: '10:00',
                durationMinutes: 60,
            }),
            { kind: 'closed_day' },
        );
    });

    it('warns closed_day for a Saturday the weekly schedule marks closed (QA-WEB-005)', () => {
        // 2026-08-22 is a Saturday; the school's weekly schedule leaves it
        // disabled (Mon-Fri only), matching the reproduction: an instructor's
        // own extra term on this day must not read as "school is open".
        assert.deepEqual(
            getSchoolHoursWarning({
                weekly: weeklyWith({
                    MONDAY: {
                        enabled: true,
                        ranges: [{ from: '08:00', to: '20:00' }],
                    },
                }),
                exceptions: [],
                date: '2026-08-22',
                startTime: '10:00',
                durationMinutes: 90,
            }),
            { kind: 'closed_day' },
        );
    });

    it('warns closure (with note) when a same-day closure overlaps', () => {
        assert.deepEqual(
            getSchoolHoursWarning({
                weekly: openMonday,
                exceptions: [
                    exception({
                        isAvailable: false,
                        from: '12:00',
                        to: '13:00',
                        note: 'Święto',
                    }),
                ],
                date: MONDAY,
                startTime: '12:30',
                durationMinutes: 30,
            }),
            { kind: 'closure', note: 'Święto' },
        );
    });

    it('is suppressed by an extra-availability exception', () => {
        assert.equal(
            getSchoolHoursWarning({
                weekly: weeklyWith({}),
                exceptions: [
                    exception({
                        isAvailable: true,
                        from: '19:00',
                        to: '21:00',
                    }),
                ],
                date: MONDAY,
                startTime: '19:30',
                durationMinutes: 60,
            }),
            null,
        );
    });

    it('returns null for malformed time input', () => {
        assert.equal(
            getSchoolHoursWarning({
                weekly: openMonday,
                exceptions: [],
                date: MONDAY,
                startTime: '',
                durationMinutes: 60,
            }),
            null,
        );
    });

    it('omits the note when a closure has no note', () => {
        assert.deepEqual(
            getSchoolHoursWarning({
                weekly: openMonday,
                exceptions: [
                    exception({
                        isAvailable: false,
                        from: '12:00',
                        to: '13:00',
                    }),
                ],
                date: MONDAY,
                startTime: '12:30',
                durationMinutes: 30,
            }),
            { kind: 'closure' },
        );
    });

    it('returns null for non-positive duration', () => {
        assert.equal(
            getSchoolHoursWarning({
                weekly: openMonday,
                exceptions: [],
                date: MONDAY,
                startTime: '10:00',
                durationMinutes: 0,
            }),
            null,
        );
    });

    it('treats a lesson ending exactly at closing time as within hours', () => {
        assert.equal(
            getSchoolHoursWarning({
                weekly: openMonday,
                exceptions: [],
                date: MONDAY,
                startTime: '16:00',
                durationMinutes: 120,
            }),
            null,
        );
    });

    it('returns null until a valid date is chosen', () => {
        for (const date of ['', 'wybierz']) {
            assert.equal(
                getSchoolHoursWarning({
                    weekly: openMonday,
                    exceptions: [],
                    date,
                    startTime: '10:00',
                    durationMinutes: 60,
                }),
                null,
            );
        }
    });
});
