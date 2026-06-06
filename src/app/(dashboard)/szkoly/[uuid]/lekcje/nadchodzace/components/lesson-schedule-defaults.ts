import type { LicenseCategoryCode } from '@/lib/category';
import { formatIsoDate } from '@/lib/formatters/date';
import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import type { LessonScheduleFormInput } from '../../lib/schemas';

const DEFAULT_LESSON_CATEGORY: LicenseCategoryCode = 'B';
const DEFAULT_LESSON_START_TIME = '10:00';
const DEFAULT_LESSON_DURATION_MINUTES = 90;
const DEFAULT_LESSON_PRACTICE_UNITS = 1;

const formatTimeInputValue = (time: string): string => time.slice(0, 5);

export const getLessonStudentCategory = (
    options: LessonSchedulingOptions,
    enrollmentUuid: string,
    fallback: LicenseCategoryCode = DEFAULT_LESSON_CATEGORY,
): LicenseCategoryCode => {
    return (
        options.students.find((student) => student.uuid === enrollmentUuid)
            ?.category ?? fallback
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
    schoolUuid: string,
    options: LessonSchedulingOptions,
    lesson?: DrivingLesson,
): LessonScheduleFormInput => {
    const enrollmentUuid =
        lesson?.courseEnrollmentUuid ?? options.students[0]?.uuid ?? '';
    const category = getLessonStudentCategory(
        options,
        enrollmentUuid,
        lesson?.category ?? DEFAULT_LESSON_CATEGORY,
    );

    return {
        schoolUuid,
        ...(lesson ? { lessonUuid: lesson.uuid } : {}),
        enrollmentUuid,
        instructorUuid: getInstructorUuid(
            options,
            category,
            lesson?.instructorUuid,
        ),
        vehicleUuid: getVehicleUuid(options, category, lesson?.vehicleUuid),
        category,
        lessonDate: lesson ? formatIsoDate(lesson.date) : '',
        startTime: lesson
            ? formatTimeInputValue(lesson.startTime)
            : DEFAULT_LESSON_START_TIME,
        durationMinutes: DEFAULT_LESSON_DURATION_MINUTES,
        practiceUnits: lesson?.practiceUnits ?? DEFAULT_LESSON_PRACTICE_UNITS,
    };
};
