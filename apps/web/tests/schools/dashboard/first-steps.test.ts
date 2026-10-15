import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { SchoolDashboardData } from '@/app/(dashboard)/szkoly/[slug]/lib/schemas/dashboard';
import { getFirstSteps } from '@/app/(dashboard)/szkoly/[slug]/shared/lib/first-steps';

import { buildSchoolPolicy } from '../../helpers/school-policy';

const closedDay = { enabled: false, ranges: [] };
const closedWeek = {
    MONDAY: closedDay,
    TUESDAY: closedDay,
    WEDNESDAY: closedDay,
    THURSDAY: closedDay,
    FRIDAY: closedDay,
    SATURDAY: closedDay,
    SUNDAY: closedDay,
};

// Only the fields the first steps read; the rest of the payload is irrelevant.
const newSchool = (overrides: Partial<SchoolDashboardData> = {}) =>
    ({
        students: {
            activeStudents: 0,
            newStudentsThisMonth: 0,
            unassignedActiveStudents: 0,
        },
        staff: {
            totalCount: 1,
            presentCount: 1,
            absentCount: 0,
            pendingCount: 0,
        },
        vehicles: {
            allCount: 0,
            availableCount: 0,
            inServiceCount: 0,
            retiredCount: 0,
            documentsDueCount: 0,
        },
        pricing: {
            totalOffersCount: 0,
            activeOffersCount: 0,
            activeCategoriesCount: 0,
            acceptingEnrollmentsCount: 0,
            lowestPrice: null,
        },
        schoolAvailability: closedWeek,
        ...overrides,
    }) as unknown as SchoolDashboardData;

const owner = buildSchoolPolicy([
    'pricing:manage',
    'action:manage_school_availability',
    'vehicles:manage',
    'staff:manage',
    'students:manage',
]).capabilities;

const keys = (steps: ReturnType<typeof getFirstSteps>) =>
    steps.map((step) => step.key);

describe('the first screen of a new school', () => {
    it('lists every step the owner can take, each leading where it is done', () => {
        const steps = getFirstSteps(newSchool(), owner, 'osk-test');

        assert.deepEqual(keys(steps), [
            'offer',
            'hours',
            'vehicle',
            'staff',
            'student',
        ]);
        assert.equal(
            steps.find((step) => step.key === 'offer')?.href,
            '/szkoly/osk-test/finanse/cennik',
        );
        assert.equal(
            steps.find((step) => step.key === 'staff')?.href,
            '/szkoly/osk-test/pracownicy/oczekujacy',
        );
    });

    it('ticks a step once it is done and keeps it in its place', () => {
        const steps = getFirstSteps(
            newSchool({
                vehicles: {
                    allCount: 1,
                    availableCount: 1,
                    inServiceCount: 0,
                    retiredCount: 0,
                    documentsDueCount: 0,
                },
                schoolAvailability: {
                    ...closedWeek,
                    MONDAY: {
                        enabled: true,
                        ranges: [{ from: '08:00', to: '16:00' }],
                    },
                },
            }),
            owner,
            'osk-test',
        );

        assert.deepEqual(keys(steps), [
            'offer',
            'hours',
            'vehicle',
            'staff',
            'student',
        ]);
        assert.deepEqual(
            steps.filter((step) => step.done).map((step) => step.key),
            ['hours', 'vehicle'],
        );
    });

    it('gives the counters back once the school has a learner', () => {
        const steps = getFirstSteps(
            newSchool({
                students: {
                    activeStudents: 1,
                    newStudentsThisMonth: 1,
                    unassignedActiveStudents: 1,
                },
            }),
            owner,
            'osk-test',
        );

        assert.deepEqual(steps, []);
    });

    it('offers nothing to a reader who can take none of the steps', () => {
        const instructor = buildSchoolPolicy(['lessons:view']).capabilities;

        assert.deepEqual(
            getFirstSteps(newSchool(), instructor, 'osk-test'),
            [],
        );
    });
});
