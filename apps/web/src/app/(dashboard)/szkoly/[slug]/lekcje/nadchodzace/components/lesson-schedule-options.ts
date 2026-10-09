import type { LicenseCategoryCode } from '@/lib/category';
import { formatDate } from '@/lib/formatters/date';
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

/** Whether some active learner has an instructor teaching their course category. */
export const hasInstructorForAnyStudent = (
    options: LessonSchedulingOptions,
): boolean =>
    options.students.some(
        (student) =>
            getMatchingLessonInstructors(options, student.category).length > 0,
    );

export const getMatchingLessonVehicles = (
    options: LessonSchedulingOptions,
    category: LicenseCategoryCode,
): LessonVehicleOption[] =>
    options.vehicles.filter((vehicle) => vehicle.category === category);

// The course start date tells apart a learner enrolled several times in the same
// category: the label repeats and the instructor is often unassigned, while the
// start date is always filled. An overdue warning comes last, being a condition.
const getStudentLessonSourceLabel = (
    student: LessonSchedulingOptions['students'][number],
) => {
    const base = `Kurs · ${student.name} · kat. ${student.category} · od ${formatDate(student.startedAt)}`;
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
        // The office knows the address of the learner it cannot spell, and two
        // namesakes on one course differ by nothing else on the row.
        searchText: student.email,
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

// An expired inspection or OC marks the option itself, the same
// way an overdue instalment marks a student option above, instead of staying
// on the separate Serwis tab two clicks away from this picker.
const getVehicleSelectLabel = (vehicle: LessonVehicleOption) => {
    const base = `${vehicle.name} · kat. ${vehicle.category}`;
    return vehicle.inspectionExpired || vehicle.insuranceExpired
        ? `${base} · Po terminie`
        : base;
};

export const getLessonVehicleSelectOptions = (
    vehicles: LessonVehicleOption[],
) =>
    vehicles.map((vehicle) => ({
        value: vehicle.uuid,
        label: getVehicleSelectLabel(vehicle),
    }));

export interface VehicleComplianceWarning {
    title: string;
    description: string;
}

/** Returns null for a vehicle in order, so the caller can render it without a guard. */
export const getVehicleComplianceWarning = (
    vehicle: LessonVehicleOption | undefined,
): VehicleComplianceWarning | null => {
    if (!vehicle) return null;

    const reasons: string[] = [];
    if (vehicle.inspectionExpired && vehicle.inspectionValidUntil) {
        reasons.push(`przegląd do ${formatDate(vehicle.inspectionValidUntil)}`);
    }
    if (vehicle.insuranceExpired && vehicle.insuranceValidUntil) {
        reasons.push(`OC do ${formatDate(vehicle.insuranceValidUntil)}`);
    }
    if (reasons.length === 0) return null;

    return {
        title: 'Wybrany pojazd jest po terminie',
        description: `${vehicle.name} ma nieaktualny termin: ${reasons.join(', ')}. Możesz zaplanować jazdę mimo to, ale auto nie powinno wtedy jeździć.`,
    };
};
