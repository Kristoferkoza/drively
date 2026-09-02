import { formatDateTime } from '@/lib/formatters/date';
import { calculatePercent, clampPercent } from '@/lib/formatters/number';
import type { DrivingLesson } from '@/lib/lesson/schemas';
import { isActiveCourseStatus } from '@/lib/status/courses';

import { COURSE_STATUS_ORDER } from './constants';
import type { MyCourse, PracticeProgress, ProgressPart } from './schemas';

export const sortMyCourses = (courses: MyCourse[]): MyCourse[] =>
    [...courses].sort((a, b) => {
        const byStatus =
            COURSE_STATUS_ORDER[a.status] - COURSE_STATUS_ORDER[b.status];
        if (byStatus !== 0) return byStatus;

        return b.startedAt.getTime() - a.startedAt.getTime();
    });

/**
 * Whether the account has at least one course that is actually still running.
 *
 * QA-WEB-090: the "you have an active course" banner used to fire off
 * `courses.length > 0`, so a school that closed the only course (completed or
 * interrupted) kept hearing they had an active one with just no ride booked
 * yet, which is false the moment the school closes the enrolment.
 */
export const hasActiveCourse = (courses: MyCourse[]): boolean =>
    courses.some((course) => isActiveCourseStatus(course.status));

/** Only the day is read off the lesson, so anything carrying a date fits. */
export const toLessonDateTime = (
    lesson: Pick<DrivingLesson, 'date'>,
    time: string,
): Date => {
    const [hours = '0', minutes = '0', seconds = '0'] = time.split(':');
    const date = new Date(lesson.date);
    date.setHours(Number(hours), Number(minutes), Number(seconds), 0);
    return date;
};

const getCourseNextLessonDate = (course: MyCourse): Date | null => {
    if (!course.nextLesson) return null;
    return toLessonDateTime(course.nextLesson, course.nextLesson.startTime);
};

export const findNearestLessonCourse = (
    courses: MyCourse[],
): MyCourse | null => {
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

export const formatCourseTitle = (
    course: Pick<MyCourse, 'category' | 'courseLabel'>,
): string =>
    course.courseLabel
        ? `Kat. ${course.category} - ${course.courseLabel}`
        : `Kat. ${course.category}`;

/**
 * QA-WEB-014: a lesson still awaiting the school's decision (SCHEDULED, but
 * its end already passed) reads as a future appointment if formatted with
 * its own date - the same label `/kalendarz` already shows for it.
 */
export const formatLessonLabel = (
    lesson: DrivingLesson | null,
    awaitingSchoolConfirmation = false,
): string => {
    if (!lesson) return 'Brak zaplanowanej lekcji';
    if (awaitingSchoolConfirmation) return 'Czeka na potwierdzenie szkoły';

    return `${formatDateTime(toLessonDateTime(lesson, lesson.startTime))} · ${lesson.instructorName}`;
};

/**
 * First aid hours are a legal subset of the theory total (§ 9 ust. 1 pkt 1 of
 * the training-hours regulation), not a block added on top of it, so the
 * course card shows one "Teoria" bar covering both instead of a third,
 * sibling block (QA-WEB-086).
 */
export const getCombinedTheoryProgress = (
    theory: ProgressPart,
    firstAid: ProgressPart,
): ProgressPart => ({
    done: theory.done + firstAid.done,
    required: theory.required + firstAid.required,
});

export interface PracticeProgressSegments {
    used: number;
    reserved: number;
    usedWithReserved: number;
    usedPercent: number;
    reservedSegmentPercent: number;
}

/**
 * Shared used/reserved/limit math for the practice progress row (QA-WEB-021),
 * so the course-list card and the course-detail page read the exact same
 * numbers instead of two independently computed ones.
 *
 * `used` falls back to `done` for an older backend response that only sends
 * done/required, keeping the row renderable without the richer accounting.
 */
export const getPracticeProgressSegments = (
    progress: PracticeProgress,
): PracticeProgressSegments => {
    const used = progress.used ?? progress.done;
    const reserved = progress.reserved ?? 0;
    const usedWithReserved = used + reserved;

    const usedPercent = clampPercent(calculatePercent(used, progress.required));
    const usedWithReservedPercent = clampPercent(
        calculatePercent(usedWithReserved, progress.required),
    );
    const reservedSegmentPercent = Math.max(
        0,
        usedWithReservedPercent - usedPercent,
    );

    return {
        used,
        reserved,
        usedWithReserved,
        usedPercent,
        reservedSegmentPercent,
    };
};
