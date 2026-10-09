import type { LicenseCategoryCode } from '@/lib/category';
import { formatIsoDate } from '@/lib/formatters/date';
import type {
    DrivingLesson,
    DrivingLessonTopic,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import {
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

/** What opened the dialog knows: the learner card its course, the calendar its instructor. */
interface LessonScheduleContext {
    lessonSourceKey?: string;
    instructorUuid?: string | null;
}

// Only context fills a field; the first entry of a list is nobody's choice, and
// a learner, instructor or vehicle picked that way was saved unnoticed.
const getInstructorUuid = (
    options: LessonSchedulingOptions,
    category: LicenseCategoryCode,
    hasSource: boolean,
    preferredUuid?: string | null,
): string => {
    const preferred = options.instructors.find(
        (instructor) => instructor.uuid === preferredUuid,
    );
    if (!preferred) return '';
    // Without a learner there is no category to hold the instructor against yet.
    return !hasSource || preferred.categories.includes(category)
        ? preferred.uuid
        : '';
};

const getVehicleUuid = (
    options: LessonSchedulingOptions,
    category: LicenseCategoryCode,
    preferredUuid?: string | null,
): string =>
    options.vehicles.some(
        (vehicle) =>
            vehicle.uuid === preferredUuid && vehicle.category === category,
    )
        ? (preferredUuid ?? '')
        : '';

export const getDefaultLessonScheduleValues = (
    schoolSlug: string,
    options: LessonSchedulingOptions,
    lesson?: DrivingLesson,
    context: LessonScheduleContext = {},
): LessonScheduleFormInput => {
    const lessonSourceKey =
        getLessonSourceKey(lesson) || context.lessonSourceKey || '';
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
            getInstructorUuid(
                options,
                category,
                Boolean(lessonSourceKey),
                context.instructorUuid,
            ),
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
