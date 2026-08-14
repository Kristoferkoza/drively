import type { LicenseCategoryCode } from '@/lib/category';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import {
    buildCourseEnrollmentLessonSourceKey,
    buildDrivingHourBalanceLessonSourceKey,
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
) => [
    ...options.students.map((student) => ({
        value: buildCourseEnrollmentLessonSourceKey(student.uuid),
        label: `Kurs · ${student.name} · kat. ${student.category}`,
    })),
    ...options.drivingHourBalances.map((balance) => ({
        value: buildDrivingHourBalanceLessonSourceKey(balance.uuid),
        label: `Saldo · ${balance.studentName} · ${balance.availableUnits} ${balance.unitLabel}`,
    })),
];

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
