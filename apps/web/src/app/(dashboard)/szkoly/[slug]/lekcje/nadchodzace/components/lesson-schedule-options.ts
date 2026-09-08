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

export const getMatchingLessonVehicles = (
    options: LessonSchedulingOptions,
    category: LicenseCategoryCode,
): LessonVehicleOption[] =>
    options.vehicles.filter((vehicle) => vehicle.category === category);

/**
 * One row of the "Kursant lub saldo godzin" select.
 *
 * QA-40: the course start date is what tells apart a learner enrolled several
 * times in the same category, who otherwise produced rows reading exactly the
 * same. It is the answer the owner already picked for the exam dialog (QA-11),
 * spelled the same way here, because the course label is usually identical
 * across one person's enrolments and the instructor is often unassigned, while
 * the start date is always filled and always differs.
 *
 * L26-FIN-02: an overdue instalment warns whoever schedules a lesson, so the
 * warning has to reach the source picker, not only the student's own card. It
 * stays last, after the date, because it is a condition of the course rather
 * than part of its identity.
 */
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

// QA-WEB-070: an expired inspection or OC marks the option itself, the same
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

/**
 * The date-named warning shown once a non-compliant vehicle is selected
 * (QA-WEB-070). Returns null for a vehicle in order, so the caller can render
 * it unconditionally without an extra guard.
 */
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
