import { formatIsoDate } from '@/lib/formatters/date';

import type { Lesson } from './schemas';

export interface LessonDayGroup {
    key: string;
    date: Date;
    lessons: Lesson[];
}

const toDateTime = (date: Date, time: string): Date => {
    const [hours = '0', minutes = '0', seconds = '0'] = time.split(':');

    const result = new Date(date);
    result.setHours(Number(hours), Number(minutes), Number(seconds), 0);

    return result;
};

export const getLessonStartDateTime = (lesson: Lesson): Date =>
    toDateTime(lesson.date, lesson.startTime);

export const getLessonEndDateTime = (lesson: Lesson): Date =>
    toDateTime(lesson.date, lesson.endTime);

const createDayGroups = (lessons: Lesson[]): LessonDayGroup[] => {
    const groups = new Map<string, LessonDayGroup>();

    for (const lesson of lessons) {
        const key = formatIsoDate(lesson.date);
        const existingGroup = groups.get(key);

        if (existingGroup) {
            existingGroup.lessons.push(lesson);
            continue;
        }

        groups.set(key, {
            key,
            date: lesson.date,
            lessons: [lesson],
        });
    }

    return Array.from(groups.values());
};

export const groupLessonsByDay = (lessons: Lesson[]): LessonDayGroup[] => {
    const sortedLessons = [...lessons].sort(
        (a, b) =>
            getLessonStartDateTime(a).getTime() -
            getLessonStartDateTime(b).getTime(),
    );

    return createDayGroups(sortedLessons);
};

/**
 * Returns upcoming lessons grouped by calendar day.
 * A lesson is treated as upcoming when its end time is not earlier than now.
 */
export const groupUpcomingLessonsByDay = (
    lessons: Lesson[],
    now = new Date(),
): LessonDayGroup[] => {
    const upcomingLessons = lessons
        .filter(
            (lesson) => getLessonEndDateTime(lesson).getTime() >= now.getTime(),
        )
        .sort(
            (a, b) =>
                getLessonStartDateTime(a).getTime() -
                getLessonStartDateTime(b).getTime(),
        );

    return createDayGroups(upcomingLessons);
};

/**
 * Returns past lessons grouped by calendar day.
 */
export const groupPastLessonsByDay = (
    lessons: Lesson[],
    now = new Date(),
): LessonDayGroup[] => {
    const pastLessons = lessons
        .filter(
            (lesson) =>
                lesson.status !== 'scheduled' ||
                getLessonEndDateTime(lesson).getTime() < now.getTime(),
        )
        .sort(
            (a, b) =>
                getLessonStartDateTime(b).getTime() -
                getLessonStartDateTime(a).getTime(),
        );

    return createDayGroups(pastLessons);
};
