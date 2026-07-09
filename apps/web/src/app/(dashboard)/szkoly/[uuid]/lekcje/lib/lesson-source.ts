import type { DrivingLesson } from '@/lib/lesson/schemas';

const COURSE_ENROLLMENT_SOURCE_PREFIX = 'course';
const DRIVING_HOUR_BALANCE_SOURCE_PREFIX = 'balance';
const LESSON_SOURCE_SEPARATOR = ':';

export type LessonSourceType =
    | typeof COURSE_ENROLLMENT_SOURCE_PREFIX
    | typeof DRIVING_HOUR_BALANCE_SOURCE_PREFIX;

export interface LessonSourceKeyParts {
    type: LessonSourceType;
    uuid: string;
}

export const buildCourseEnrollmentLessonSourceKey = (uuid: string): string =>
    `${COURSE_ENROLLMENT_SOURCE_PREFIX}${LESSON_SOURCE_SEPARATOR}${uuid}`;

export const buildDrivingHourBalanceLessonSourceKey = (uuid: string): string =>
    `${DRIVING_HOUR_BALANCE_SOURCE_PREFIX}${LESSON_SOURCE_SEPARATOR}${uuid}`;

export const parseLessonSourceKey = (
    value: string,
): LessonSourceKeyParts | null => {
    const [type, uuid] = value.split(LESSON_SOURCE_SEPARATOR);
    if (
        type !== COURSE_ENROLLMENT_SOURCE_PREFIX &&
        type !== DRIVING_HOUR_BALANCE_SOURCE_PREFIX
    ) {
        return null;
    }
    if (!uuid) return null;

    return { type, uuid };
};

export const getLessonSourceKey = (lesson?: DrivingLesson): string => {
    if (lesson?.drivingHourBalanceUuid) {
        return buildDrivingHourBalanceLessonSourceKey(
            lesson.drivingHourBalanceUuid,
        );
    }
    if (lesson?.courseEnrollmentUuid) {
        return buildCourseEnrollmentLessonSourceKey(
            lesson.courseEnrollmentUuid,
        );
    }
    return '';
};
