'use client';

import { useEffect, useState } from 'react';

import {
    formatScheduleCalendarMinutes,
    getScheduleCalendarMinuteTop,
} from '../time';

const SCHEDULE_CALENDAR_NOW_LINE_REFRESH_MS = 60_000;

/**
 * Current-time marker drawn across the column of the current day.
 *
 * The minute value is resolved after mount, so server and client markup stay
 * identical and the line simply appears once the column is interactive. The
 * square dot and the glow follow the "Tablica" theme: the glow token is
 * transparent in the light theme and only lights up in dark.
 */
export const ScheduleCalendarNowLine = () => {
    const [nowMinutes, setNowMinutes] = useState<number | null>(null);

    useEffect(() => {
        const readCurrentMinutes = () => {
            const now = new Date();

            setNowMinutes(now.getHours() * 60 + now.getMinutes());
        };

        readCurrentMinutes();
        const refreshTimer = window.setInterval(
            readCurrentMinutes,
            SCHEDULE_CALENDAR_NOW_LINE_REFRESH_MS,
        );

        return () => window.clearInterval(refreshTimer);
    }, []);

    if (nowMinutes === null) return null;

    return (
        <div
            className="border-primary-text pointer-events-none absolute inset-x-0 z-20 border-t-2"
            style={{ top: `${getScheduleCalendarMinuteTop(nowMinutes)}%` }}
            data-schedule-calendar-now-line="true"
        >
            <span className="bg-primary-text absolute -top-[5px] -left-[5px] size-2 rounded-[2px]" />
            <span className="text-primary-text bg-card text-xxs absolute -top-4.5 right-1 rounded-md px-1 font-bold tabular-nums">
                <span className="sr-only">Aktualny czas </span>
                {formatScheduleCalendarMinutes(nowMinutes)}
            </span>
        </div>
    );
};
