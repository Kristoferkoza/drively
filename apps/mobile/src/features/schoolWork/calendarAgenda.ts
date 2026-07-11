import { formatDate } from '@/lib/date';

import { type CalendarEvent } from './calendarApi';

// Pure week math + agenda grouping for the instructor calendar. Weeks are
// Monday-based (Polish convention). Dates are handled as local 'YYYY-MM-DD'
// strings to avoid timezone drift across the day boundary.

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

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

export type CalendarDay = {
    date: string;
    events: CalendarEvent[];
};

// Group events into day buckets, ascending by date then start time. Only days
// with events are returned (empty days are simply absent from the agenda).
export function groupEventsByDay(events: CalendarEvent[]): CalendarDay[] {
    const byDate = new Map<string, CalendarEvent[]>();
    for (const event of events) {
        const bucket = byDate.get(event.date);
        if (bucket) {
            bucket.push(event);
        } else {
            byDate.set(event.date, [event]);
        }
    }

    return [...byDate.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, dayEvents]) => ({
            date,
            // dayEvents is a fresh array owned here, so sort in place.
            events: dayEvents.sort((a, b) =>
                a.startTime.localeCompare(b.startTime),
            ),
        }));
}
