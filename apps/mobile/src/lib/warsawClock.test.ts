/**
 * L26-MOB-B01: the hour on the phone is the school's hour.
 *
 * The device timezone is forced to something far from Warsaw before the module
 * is imported. Every assertion below is written so that falling back to device
 * local time changes the answer: at UTC-5 a lesson at 08:00+02:00 reads 01:00,
 * and an agenda header lands on the previous evening and names the wrong day.
 *
 * The zone is forced in `jest.globalSetup.js`, before the workers boot. Setting
 * it inside this file was tried first and does nothing: Node has already
 * resolved the zone, so every assertion below passed on a Warsaw machine for the
 * wrong reason. The first test is the guard that caught it.
 */

import { formatDateTime, formatDayHeader, warsawParts } from '@/lib/date';

describe('a device far from Warsaw', () => {
    it('is really running on the forced timezone', () => {
        // Guards the guard: if TZ stopped applying, every test below would pass
        // for the wrong reason on a machine that is already in Warsaw.
        expect(new Date('2026-07-14T08:00:00Z').getHours()).toBe(4);
    });

    it('shows a summer lesson at the school hour, not the device hour', () => {
        // 08:00 UTC in July is 10:00 in Warsaw and 04:00 in New York.
        expect(formatDateTime('2026-07-14T08:00:00Z')).toBe(
            '14.07.2026, 10:00',
        );
    });

    it('shows a winter lesson at the school hour', () => {
        // 08:00 UTC in January is 09:00 in Warsaw: one hour, not two.
        expect(formatDateTime('2026-01-14T08:00:00Z')).toBe(
            '14.01.2026, 09:00',
        );
    });

    it('keeps an evening lesson on the day the school calls it', () => {
        // 22:30 UTC is already the next day in Warsaw and still the previous
        // evening in New York.
        expect(formatDateTime('2026-07-14T22:30:00Z')).toBe(
            '15.07.2026, 00:30',
        );
    });

    it('names the weekday of the school day, not of the device evening', () => {
        expect(formatDayHeader('2026-01-15')).toBe('czwartek, 15.01.2026');
    });
});

describe('the summer time boundary', () => {
    it('switches at the last Sunday of March, not on the first of April', () => {
        // 2026-03-29 01:00 UTC is the moment Poland moves to UTC+2.
        expect(warsawParts(new Date('2026-03-29T00:59:00Z')).hours).toBe(1);
        expect(warsawParts(new Date('2026-03-29T01:00:00Z')).hours).toBe(3);
    });

    it('switches back at the last Sunday of October', () => {
        expect(warsawParts(new Date('2026-10-25T00:59:00Z')).hours).toBe(2);
        expect(warsawParts(new Date('2026-10-25T01:00:00Z')).hours).toBe(2);
        expect(warsawParts(new Date('2026-10-25T01:00:00Z')).day).toBe(25);
    });

    it('handles a year where the last Sunday is the 31st', () => {
        // 2027-10-31 is a Sunday, so the naive "last weekend" arithmetic that
        // subtracts a fixed number of days would land in the wrong week.
        expect(warsawParts(new Date('2027-10-31T00:59:00Z')).hours).toBe(2);
        expect(warsawParts(new Date('2027-10-31T01:00:00Z')).hours).toBe(2);
    });
});
