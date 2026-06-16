import type { LicenseCategoryCode } from '@/lib/category';
import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import {
    buildCourseEnrollmentLessonSourceKey,
    buildDrivingHourBalanceLessonSourceKey,
    getLessonSourceKey,
} from '../../lib/lesson-source';

type LessonInstructorOption = LessonSchedulingOptions['instructors'][number];
type LessonVehicleOption = LessonSchedulingOptions['vehicles'][number];

export const getMatchingLessonInstructors = (
    options: LessonSchedulingOptions,
    category: LicenseCategoryCode,
): LessonInstructorOption[] =>
    options.instructors.filter((instructor) =>
        instructor.categories.includes(category),
    );

export const getMatchingLessonVehicles = (
    options: LessonSchedulingOptions,
    category: LicenseCategoryCode,
): LessonVehicleOption[] =>
    options.vehicles.filter((vehicle) => vehicle.category === category);

export const getLessonSourceSelectOptions = (
    options: LessonSchedulingOptions,
    lesson?: DrivingLesson,
) => {
    const sourceOptions = [
        ...options.students.map((student) => ({
            value: buildCourseEnrollmentLessonSourceKey(student.uuid),
            label: `Kurs · ${student.name} · kat. ${student.category} · ${student.email}`,
        })),
        ...options.drivingHourBalances.map((balance) => ({
            value: buildDrivingHourBalanceLessonSourceKey(balance.uuid),
            label: `Saldo · ${balance.studentName} · ${balance.serviceName} · ${balance.availableUnits} ${balance.unitLabel}`,
        })),
    ];

    const lessonSourceKey = getLessonSourceKey(lesson);
    if (
        lesson &&
        lessonSourceKey &&
        !sourceOptions.some((option) => option.value === lessonSourceKey)
    ) {
        sourceOptions.push({
            value: lessonSourceKey,
            label:
                lesson.sourceType === 'driving_hour_balance'
                    ? `Saldo · ${lesson.studentName} · ${lesson.serviceName || 'Jazdy doszkalające'}`
                    : `Kurs · ${lesson.studentName} · kat. ${lesson.category}`,
        });
    }

    return sourceOptions;
};

export const getLessonInstructorSelectOptions = (
    instructors: LessonInstructorOption[],
) =>
    instructors.map((instructor) => ({
        value: instructor.uuid,
        label: instructor.name,
    }));

export const getLessonVehicleSelectOptions = (
    vehicles: LessonVehicleOption[],
) =>
    vehicles.map((vehicle) => ({
        value: vehicle.uuid,
        label: `${vehicle.name} · kat. ${vehicle.category}`,
    }));
