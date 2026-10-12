import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getLessonSourceSelectOptions,
    getLessonVehicleSelectOptions,
    getVehicleComplianceWarning,
    hasInstructorForAnyStudent,
} from '@/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/lesson-schedule-options';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

const studentUuid = '00000000-0000-4000-8000-000000000101';
const secondEnrolmentUuid = '00000000-0000-4000-8000-000000000102';
const balanceUuid = '00000000-0000-4000-8000-000000000301';
const vehicleUuid = '00000000-0000-4000-8000-000000000401';

type LessonVehicleOption = LessonSchedulingOptions['vehicles'][number];

const buildVehicle = (
    overrides: Partial<LessonVehicleOption> = {},
): LessonVehicleOption => ({
    uuid: vehicleUuid,
    name: 'Kia Rio',
    category: 'B',
    inspectionValidUntil: null,
    inspectionExpired: false,
    insuranceValidUntil: null,
    insuranceExpired: false,
    ...overrides,
});

type LessonStudentOption = LessonSchedulingOptions['students'][number];

const buildStudent = (
    overrides: Partial<LessonStudentOption> = {},
): LessonStudentOption => ({
    uuid: studentUuid,
    name: 'Piotr Kursant',
    email: 'piotr@example.com',
    category: 'B',
    startedAt: new Date('2026-01-10'),
    overdueInstallmentAmount: 0,
    accountActivated: true,
    ...overrides,
});

// `formatMoney` renders the space before "zł" as a non-breaking space; the
// exact character is an ICU formatting detail, not part of what this test
// verifies.
const normalizeSpaces = (value: string) => value.replace(/\s/g, ' ');

const getOptions = (
    overrides: Partial<LessonSchedulingOptions> = {},
): LessonSchedulingOptions => ({
    students: [],
    drivingHourBalances: [],
    instructors: [],
    vehicles: [],
    ...overrides,
});

describe('getLessonSourceSelectOptions', () => {
    it('appends the overdue instalment amount to a student option label (QA-WEB-024)', () => {
        const [option] = getLessonSourceSelectOptions(
            getOptions({
                students: [buildStudent({ overdueInstallmentAmount: 1500 })],
            }),
        );
        assert.ok(option);

        assert.equal(
            normalizeSpaces(option.label),
            'Kurs · Piotr Kursant · kat. B · od 10.01.2026 · Zaległość 1500 zł',
        );
    });

    it('leaves a student option label untouched when nothing is overdue', () => {
        const [option] = getLessonSourceSelectOptions(
            getOptions({
                students: [buildStudent()],
            }),
        );
        assert.ok(option);

        assert.equal(
            option.label,
            'Kurs · Piotr Kursant · kat. B · od 10.01.2026',
        );
    });

    // The start date tells apart two enrolments of one student in one category,
    // as in the exam dialog.
    it('tells apart two enrolments of one student in the same category', () => {
        const options = getLessonSourceSelectOptions(
            getOptions({
                students: [
                    buildStudent({ startedAt: new Date('2025-03-04') }),
                    buildStudent({
                        uuid: secondEnrolmentUuid,
                        startedAt: new Date('2026-01-10'),
                    }),
                ],
            }),
        );

        assert.deepEqual(
            options.map((option) => option.label),
            [
                'Kurs · Piotr Kursant · kat. B · od 04.03.2025',
                'Kurs · Piotr Kursant · kat. B · od 10.01.2026',
            ],
        );
        assert.notEqual(options[0]?.value, options[1]?.value);
    });

    it('does not carry an overdue instalment warning onto a driving-hour balance option', () => {
        const options = getLessonSourceSelectOptions(
            getOptions({
                drivingHourBalances: [
                    {
                        uuid: balanceUuid,
                        serviceName: 'Jazdy doszkalające kat. B',
                        category: 'B',
                        purchasedUnits: 2,
                        usedUnits: 0,
                        scheduledUnits: 0,
                        availableUnits: 2,
                        unitLabel: 'godz.',
                        studentName: 'Piotr Kursant',
                        studentEmail: 'piotr@example.com',
                    },
                ],
            }),
        );

        assert.equal(options[0]?.label, 'Saldo · Piotr Kursant · 2 godz.');
    });
});

describe('getLessonVehicleSelectOptions', () => {
    it('marks a vehicle past its inspection or OC date (QA-WEB-070)', () => {
        const [option] = getLessonVehicleSelectOptions([
            buildVehicle({ inspectionExpired: true }),
        ]);

        assert.equal(option?.label, 'Kia Rio · kat. B · Po terminie');
    });

    it('leaves an in-order vehicle label untouched', () => {
        const [option] = getLessonVehicleSelectOptions([buildVehicle()]);

        assert.equal(option?.label, 'Kia Rio · kat. B');
    });
});

describe('getVehicleComplianceWarning', () => {
    it('returns null for an undefined selection', () => {
        assert.equal(getVehicleComplianceWarning(undefined), null);
    });

    it('returns null for a vehicle in order', () => {
        assert.equal(getVehicleComplianceWarning(buildVehicle()), null);
    });

    it('names the expired inspection date (QA-WEB-070)', () => {
        const warning = getVehicleComplianceWarning(
            buildVehicle({
                inspectionExpired: true,
                inspectionValidUntil: '2026-08-10',
            }),
        );

        assert.equal(warning?.title, 'Wybrany pojazd jest po terminie');
        assert.match(warning?.description ?? '', /przegląd do 10\.08\.2026/);
    });

    it('names both dates when inspection and OC are both expired', () => {
        const warning = getVehicleComplianceWarning(
            buildVehicle({
                inspectionExpired: true,
                inspectionValidUntil: '2026-08-10',
                insuranceExpired: true,
                insuranceValidUntil: '2026-08-18',
            }),
        );

        assert.match(
            warning?.description ?? '',
            /przegląd do 10\.08\.2026, OC do 18\.08\.2026/,
        );
    });
});

describe('hasInstructorForAnyStudent', () => {
    const instructor = (categories: LessonStudentOption['category'][]) => ({
        uuid: '00000000-0000-4000-8000-000000000501',
        name: 'Adam Instruktor',
        email: 'adam@example.com',
        categories,
    });

    it('needs an instructor teaching some learner category', () => {
        const students = [buildStudent({ category: 'B' })];

        assert.equal(
            hasInstructorForAnyStudent(
                getOptions({ students, instructors: [instructor(['A'])] }),
            ),
            false,
        );
        assert.equal(
            hasInstructorForAnyStudent(
                getOptions({ students, instructors: [instructor(['A', 'B'])] }),
            ),
            true,
        );
    });

    it('has nobody to teach without learners', () => {
        assert.equal(
            hasInstructorForAnyStudent(
                getOptions({ instructors: [instructor(['B'])] }),
            ),
            false,
        );
    });
});
