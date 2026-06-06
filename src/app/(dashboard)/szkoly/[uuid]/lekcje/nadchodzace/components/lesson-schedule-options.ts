import type { LicenseCategoryCode } from '@/lib/category';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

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

export const getLessonStudentSelectOptions = (
    options: LessonSchedulingOptions,
) =>
    options.students.map((student) => ({
        value: student.uuid,
        label: `${student.name} · kat. ${student.category} · ${student.email}`,
    }));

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
