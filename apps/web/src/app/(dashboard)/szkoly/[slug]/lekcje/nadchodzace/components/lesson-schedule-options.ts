import type { LicenseCategoryCode } from '@/lib/category';
import { formatMoney } from '@/lib/formatters/money';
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

// L26-FIN-02: an overdue instalment warns whoever schedules a lesson, so the
// warning has to reach the source picker, not only the student's own card.
const getStudentLessonSourceLabel = (
    student: LessonSchedulingOptions['students'][number],
) => {
    const base = `Kurs · ${student.name} · kat. ${student.category}`;
    return student.overdueInstallmentAmount > 0
        ? `${base} · Zaległość ${formatMoney(student.overdueInstallmentAmount)}`
        : base;
};

export const getLessonSourceSelectOptions = (
    options: LessonSchedulingOptions,
) => [
    ...options.students.map((student) => ({
        value: buildCourseEnrollmentLessonSourceKey(student.uuid),
        label: getStudentLessonSourceLabel(student),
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
