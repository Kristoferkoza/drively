import { toISODate } from '@/lib/date';

import { type CourseLesson } from './api';

const MONTHS_PL = [
    'styczeń',
    'luty',
    'marzec',
    'kwiecień',
    'maj',
    'czerwiec',
    'lipiec',
    'sierpień',
    'wrzesień',
    'październik',
    'listopad',
    'grudzień',
];

/**
 * A calendar month as the range the backend takes.
 *
 * The learner's calendar endpoint caps a request at 31 days, which is exactly
 * one month - so a month is both the natural unit to read and the largest one
 * that fits a single call.
 */
export type LessonMonth = {
    /** First day of the month, local. */
    start: Date;
    dateFrom: string;
    dateTo: string;
    label: string;
};

export function monthOf(date: Date): LessonMonth {
    const start = new Date(date.getFullYear(), date.getMonth(), 1);
    // Day 0 of the next month is the last day of this one, which is how the
    // length of February stays the calendar's problem rather than ours.
    const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);

    return {
        start,
        dateFrom: toISODate(start),
        dateTo: toISODate(end),
        label: `${MONTHS_PL[start.getMonth()]} ${start.getFullYear()}`,
    };
}

export function shiftMonth(month: LessonMonth, by: number): LessonMonth {
    return monthOf(
        new Date(month.start.getFullYear(), month.start.getMonth() + by, 1),
    );
}

export type LessonDaySection = { date: string; data: CourseLesson[] };

/** Day sections, days ascending and lessons within a day by start time. */
export function groupLessonsByDay(
    lessons: readonly CourseLesson[],
): LessonDaySection[] {
    const byDay = new Map<string, CourseLesson[]>();
    for (const lesson of lessons) {
        const day = byDay.get(lesson.date) ?? [];
        day.push(lesson);
        byDay.set(lesson.date, day);
    }

    return [...byDay.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, data]) => ({
            date,
            data: [...data].sort((x, y) =>
                x.startTime.localeCompare(y.startTime),
            ),
        }));
}

/**
 * One line about the month, or an empty string when there is nothing to say.
 *
 * Counted on the domain status, not on the tone: cancelled and expired share a
 * muted colour with nothing in particular, and a lesson that never happened
 * must not be counted as one that did. What is neither driven nor upcoming
 * stays out of the line rather than being folded into a total that would then
 * mean nothing.
 */
export function summariseMonth(lessons: readonly CourseLesson[]): string {
    const count = (status: string) =>
        lessons.filter((lesson) => lesson.status === status).length;

    const done = count('completed');
    const ahead = count('scheduled') + count('proposed');

    // The noun ("jazda") is left out, so only the singular differs: every count
    // from two up takes the same adjective form.
    return [
        done > 0 ? `${done} ${done === 1 ? 'odbyta' : 'odbyte'}` : '',
        ahead > 0
            ? `${ahead} ${ahead === 1 ? 'zaplanowana' : 'zaplanowane'}`
            : '',
    ]
        .filter(Boolean)
        .join(' · ');
}
