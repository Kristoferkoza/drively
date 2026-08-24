import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getLessonSourceSelectOptions } from '@/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/lesson-schedule-options';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

const studentUuid = '00000000-0000-4000-8000-000000000101';
const balanceUuid = '00000000-0000-4000-8000-000000000301';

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
                students: [
                    {
                        uuid: studentUuid,
                        name: 'Piotr Kursant',
                        email: 'piotr@example.com',
                        category: 'B',
                        overdueInstallmentAmount: 1500,
                    },
                ],
            }),
        );

        assert.equal(
            normalizeSpaces(option.label),
            'Kurs · Piotr Kursant · kat. B · Zaległość 1500 zł',
        );
    });

    it('leaves a student option label untouched when nothing is overdue', () => {
        const [option] = getLessonSourceSelectOptions(
            getOptions({
                students: [
                    {
                        uuid: studentUuid,
                        name: 'Piotr Kursant',
                        email: 'piotr@example.com',
                        category: 'B',
                        overdueInstallmentAmount: 0,
                    },
                ],
            }),
        );

        assert.equal(option.label, 'Kurs · Piotr Kursant · kat. B');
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
