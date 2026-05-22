import type { DrivingLesson } from '@/lib/lesson/schemas';
import { formatDate, formatDateTime } from '@/utils/date';

import { COURSE_STATUS_ORDER } from './constants';
import type { MyCourse, ProgressPart } from './schemas';

export const sortMyCourses = (courses: MyCourse[]): MyCourse[] =>
    [...courses].sort((a, b) => {
        const byStatus =
            COURSE_STATUS_ORDER[a.status] - COURSE_STATUS_ORDER[b.status];
        if (byStatus !== 0) return byStatus;

        return b.startedAt.getTime() - a.startedAt.getTime();
    });

export const toLessonDateTime = (
    lesson: DrivingLesson,
    time: string,
): Date => {
    const [hours = '0', minutes = '0', seconds = '0'] = time.split(':');
    const date = new Date(lesson.date);
    date.setHours(Number(hours), Number(minutes), Number(seconds), 0);
    return date;
};

export const getCourseNextLessonDate = (course: MyCourse): Date | null => {
    if (!course.nextLesson) return null;
    return toLessonDateTime(course.nextLesson, course.nextLesson.startTime);
};

export const findNearestLessonCourse = (courses: MyCourse[]): MyCourse | null => {
    return courses.reduce<MyCourse | null>((nearest, course) => {
        const currentDate = getCourseNextLessonDate(course);
        if (!currentDate) return nearest;

        const nearestDate = nearest ? getCourseNextLessonDate(nearest) : null;
        if (!nearestDate || currentDate.getTime() < nearestDate.getTime()) {
            return course;
        }

        return nearest;
    }, null);
};

export const progressPercent = ({ done, required }: ProgressPart): number => {
    if (!required || required <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round((done / required) * 100)));
};

export const formatDateLabel = (date: Date | null): string =>
    date ? formatDate(date) : '—';

export const formatDateTimeLabel = (date: Date | null): string =>
    date ? formatDateTime(date) : '—';

export const formatLessonLabel = (lesson: DrivingLesson | null): string => {
    if (!lesson) return 'Brak zaplanowanej lekcji';

    return `${formatDateTime(toLessonDateTime(lesson, lesson.startTime))} · ${lesson.instructorName}`;
};

export const formatMoney = (amount: number): string =>
    new Intl.NumberFormat('pl-PL', {
        style: 'currency',
        currency: 'PLN',
        maximumFractionDigits: 0,
    }).format(amount);
