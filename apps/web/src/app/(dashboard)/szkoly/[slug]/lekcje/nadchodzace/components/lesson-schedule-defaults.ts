import type { LicenseCategoryCode } from '@/lib/category';
import { formatIsoDate } from '@/lib/formatters/date';
import type {
    DrivingLesson,
    DrivingLessonTopic,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import {
    buildCourseEnrollmentLessonSourceKey,
    buildDrivingHourBalanceLessonSourceKey,
    getLessonSourceKey,
    parseLessonSourceKey,
} from '../../lib/lesson-source';
import type { LessonScheduleFormInput } from '../../lib/schemas';

const DEFAULT_LESSON_CATEGORY: LicenseCategoryCode = 'B';
const DEFAULT_LESSON_START_TIME = '10:00';
const DEFAULT_LESSON_DURATION_MINUTES = 90;
const DEFAULT_LESSON_TOPIC: DrivingLessonTopic = 'GENERAL';

const formatTimeInputValue = (time: string): string => time.slice(0, 5);

const parseTimeToMinutes = (time: string): number => {
    const [hoursRaw, minutesRaw] = time.split(':');
    const hours = Number(hoursRaw);
    const minutes = Number(minutesRaw);

    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
        return DEFAULT_LESSON_DURATION_MINUTES;
    }

    return hours * 60 + minutes;
};

const getLessonDurationMinutes = (lesson: DrivingLesson): number => {
    const startMinutes = parseTimeToMinutes(lesson.startTime);
    const endMinutes = parseTimeToMinutes(lesson.endTime);

    if (endMinutes <= startMinutes) return DEFAULT_LESSON_DURATION_MINUTES;

    return endMinutes - startMinutes;
};

export const getLessonSourceCategory = (
    options: LessonSchedulingOptions,
    lessonSourceKey: string,
    fallback: LicenseCategoryCode = DEFAULT_LESSON_CATEGORY,
): LicenseCategoryCode => {
    const source = parseLessonSourceKey(lessonSourceKey);
    if (!source) return fallback;

    if (source.type === 'course') {
        return (
            options.students.find((student) => student.uuid === source.uuid)
                ?.category ?? fallback
        );
    }

    return (
        options.drivingHourBalances.find(
            (balance) => balance.uuid === source.uuid,
        )?.category ?? fallback
    );
};

const getInstructorUuid = (
    options: LessonSchedulingOptions,
    category: LicenseCategoryCode,
    preferredUuid?: string | null,
): string => {
    const matchingInstructors = options.instructors.filter((instructor) =>
        instructor.categories.includes(category),
    );

    if (
        preferredUuid &&
        matchingInstructors.some(
            (instructor) => instructor.uuid === preferredUuid,
        )
    ) {
        return preferredUuid;
    }

    return matchingInstructors[0]?.uuid ?? '';
};

const getInstructorCategories = (
    options: LessonSchedulingOptions,
    instructorUuid?: string | null,
): LicenseCategoryCode[] =>
    options.instructors.find((instructor) => instructor.uuid === instructorUuid)
        ?.categories ?? [];

const getDefaultLessonSourceKey = (
    options: LessonSchedulingOptions,
    lesson?: DrivingLesson,
    preferredInstructorUuid?: string | null,
): string => {
    const lessonSourceKey = getLessonSourceKey(lesson);
    if (lessonSourceKey) return lessonSourceKey;

    const preferredCategories = getInstructorCategories(
        options,
        preferredInstructorUuid,
    );
    const isPreferredCategory = (category: LicenseCategoryCode): boolean =>
        preferredCategories.length === 0 ||
        preferredCategories.includes(category);

    const matchingStudent =
        options.students.find((student) =>
            isPreferredCategory(student.category),
        ) ?? options.students[0];
    if (matchingStudent) {
        return buildCourseEnrollmentLessonSourceKey(matchingStudent.uuid);
    }

    const matchingBalance =
        options.drivingHourBalances.find(
            (balance) =>
                balance.category !== null &&
                isPreferredCategory(balance.category),
        ) ?? options.drivingHourBalances[0];
    if (matchingBalance) {
        return buildDrivingHourBalanceLessonSourceKey(matchingBalance.uuid);
    }

    return '';
};

const getVehicleUuid = (
    options: LessonSchedulingOptions,
    category: LicenseCategoryCode,
    preferredUuid?: string | null,
): string => {
    const matchingVehicles = options.vehicles.filter(
        (vehicle) => vehicle.category === category,
    );

    if (
        preferredUuid &&
        matchingVehicles.some((vehicle) => vehicle.uuid === preferredUuid)
    ) {
        return preferredUuid;
    }

    return matchingVehicles[0]?.uuid ?? '';
};

export const getDefaultLessonScheduleValues = (
    schoolSlug: string,
    options: LessonSchedulingOptions,
    lesson?: DrivingLesson,
    defaultInstructorUuid?: string | null,
): LessonScheduleFormInput => {
    const lessonSourceKey = getDefaultLessonSourceKey(
        options,
        lesson,
        defaultInstructorUuid,
    );
    const category = getLessonSourceCategory(
        options,
        lessonSourceKey,
        lesson?.category ?? DEFAULT_LESSON_CATEGORY,
    );

    return {
        schoolSlug,
        ...(lesson ? { lessonUuid: lesson.uuid } : {}),
        lessonSourceKey,
        instructorUuid:
            lesson?.instructorUuid ??
            getInstructorUuid(options, category, defaultInstructorUuid),
        vehicleUuid: getVehicleUuid(options, category, lesson?.vehicleUuid),
        category,
        lessonDate: lesson ? formatIsoDate(lesson.date) : '',
        startTime: lesson
            ? formatTimeInputValue(lesson.startTime)
            : DEFAULT_LESSON_START_TIME,
        durationMinutes: lesson
            ? getLessonDurationMinutes(lesson)
            : DEFAULT_LESSON_DURATION_MINUTES,
        topic: lesson?.topic ?? DEFAULT_LESSON_TOPIC,
        startLocation: lesson?.startLocation ?? '',
        startLocationNote: lesson?.startLocationNote ?? '',
        requiresStudentConfirmation: false,
        extendAvailability: false,
    };
};
