import { formatDate, toISODate } from '@/lib/date';
import { groupByDay } from '@/lib/groupByDay';

import { type CalendarEvent } from './calendarApi';

// Pure week math + agenda grouping for the instructor calendar. Weeks are
// Monday-based (Polish convention). Dates are handled as local 'YYYY-MM-DD'
// strings to avoid timezone drift across the day boundary.

export function addDays(date: Date, days: number): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

// Monday 00:00 of the week containing `date` (local).
export function startOfWeek(date: Date): Date {
    const local = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const mondayOffset = (local.getDay() + 6) % 7; // Sun=0 -> 6, Mon=1 -> 0
    return addDays(local, -mondayOffset);
}

// e.g. "13.07 – 19.07.2026" for the week header.
export function formatWeekRange(weekStart: Date): string {
    const weekEnd = addDays(weekStart, 6);
    return `${formatDate(toISODate(weekStart)).slice(0, 5)} – ${formatDate(
        toISODate(weekEnd),
    )}`;
}

export { groupByDay as groupEventsByDay };
