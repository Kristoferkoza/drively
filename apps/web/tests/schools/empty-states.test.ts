import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    NO_COURSES_DESCRIPTION,
    getNoLessonEmptyState,
} from '@/app/(dashboard)/moje-kursy/lib/empty-states';
import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import {
    getCourseLessonsEmptyDescription,
    getCourseOffersEmptyDescription,
    getDocumentsEmptyDescription,
    getInstallmentsEmptyDescription,
    getPricingReadOnlyNotice,
    getServicesEmptyDescription,
    getSettingsReadOnlyNotice,
    getStudentLeadsEmptyDescription,
    getStudentsEmptyDescription,
    getTheorySessionsEmptyDescription,
    getUpcomingLessonsEmptyState,
    getVehiclesEmptyDescription,
    hasRecordedRevenue,
} from '@/app/(dashboard)/szkoly/[slug]/shared/lib/empty-states';

const course = (uuid: string, status: MyCourse['status']) =>
    ({ uuid, status }) as MyCourse;

describe('an empty list names the first step its reader can take', () => {
    it('(1) leads a learner with one active course to its lessons, not back to the same page', () => {
        const one = getNoLessonEmptyState([course('c-1', 'ACTIVE')]);
        assert.deepEqual(one.action, {
            href: '/moje-kursy/c-1/jazdy',
            label: 'Przejdź do jazd',
        });

        const two = getNoLessonEmptyState([
            course('c-1', 'ACTIVE'),
            course('c-2', 'ACTIVE'),
        ]);
        assert.equal(two.action, null);
        assert.match(two.description, /w wybranym kursie poniżej/);
    });

    it('(2) does not promise leads from a public entry the pilot does not have', () => {
        assert.match(
            getStudentLeadsEmptyDescription(false),
            /wróci razem z publicznym profilem/,
        );
        assert.match(
            getStudentLeadsEmptyDescription(true),
            /Tu trafiają pytania z publicznego profilu/,
        );
    });

    it('(3) tells a reader without the settings right why branches cannot be added', () => {
        assert.match(
            getSettingsReadOnlyNotice(false) ?? '',
            /tylko do podglądu/,
        );
        assert.equal(getSettingsReadOnlyNotice(true), null);

        const branches = readFileSync(
            'src/app/(dashboard)/szkoly/[slug]/szkola/oddzialy/page.tsx',
            'utf8',
        );
        assert.match(
            branches,
            /<ReadOnlyNotice\s+notice=\{getSettingsReadOnlyNotice\(\s*access\.canEditSchoolSettings,?\s*\)\}/,
        );
    });

    it('(3b) tells a reader without the pricing right that the price list is a preview', () => {
        assert.match(
            getPricingReadOnlyNotice(false) ?? '',
            /tylko do podglądu cennika/,
        );
        assert.equal(getPricingReadOnlyNotice(true), null);

        for (const file of [
            'cennik/components/CourseOffersList.tsx',
            'cennik/[offerUuid]/page.tsx',
            'uslugi/components/ServicesList.tsx',
        ]) {
            const source = readFileSync(
                `src/app/(dashboard)/szkoly/[slug]/finanse/${file}`,
                'utf8',
            );
            assert.match(
                source,
                /<ReadOnlyNotice\s+notice=\{getPricingReadOnlyNotice\(\s*canManagePricing,?\s*\)\}/,
                file,
            );
        }
    });

    it('(4) gives the scheduler a first step and tells an instructor what changes', () => {
        const manager = getUpcomingLessonsEmptyState(
            {
                canManageLessons: true,
                canTeachLessons: false,
                canViewStudents: true,
            },
            'osk-test',
        );
        assert.match(manager.description, /„Zaplanuj jazdę”/);
        assert.equal(manager.action?.href, '/szkoly/osk-test/kursanci');

        // A scheduler who may not see the students would be sent to a refusal.
        const schedulerWithoutStudents = getUpcomingLessonsEmptyState(
            {
                canManageLessons: true,
                canTeachLessons: false,
                canViewStudents: false,
            },
            'osk-test',
        );
        assert.match(schedulerWithoutStudents.description, /„Zaplanuj jazdę”/);
        assert.equal(schedulerWithoutStudents.action, null);

        const instructor = getUpcomingLessonsEmptyState(
            {
                canManageLessons: false,
                canTeachLessons: true,
                canViewStudents: true,
            },
            'osk-test',
        );
        assert.match(instructor.description, /biuro przypisze Ci kursantów/);
        assert.equal(instructor.action, null);
    });

    it('(5) draws no chart for a school that has not earned anything yet', () => {
        assert.equal(
            hasRecordedRevenue([{ revenue: 0 }, { revenue: 0 }]),
            false,
        );
        assert.equal(
            hasRecordedRevenue([{ revenue: 0 }, { revenue: 1200 }]),
            true,
        );
    });

    it('(6) does not ask an instructor to enrol a learner', () => {
        assert.match(
            getStudentsEmptyDescription({
                canManageStudents: true,
                canTeachLessons: true,
            }),
            /Gdy zapiszesz pierwszego kursanta/,
        );
        const instructor = getStudentsEmptyDescription({
            canManageStudents: false,
            canTeachLessons: true,
        });
        assert.doesNotMatch(instructor, /zapiszesz/);
        assert.match(instructor, /biuro przypisze Cię jako instruktora/);
    });

    it('(7) tells a learner with no course when one appears and whom to ask', () => {
        assert.match(NO_COURSES_DESCRIPTION, /gdy szkoła wpisze Twój zapis/);
        assert.match(NO_COURSES_DESCRIPTION, /odezwij się do swojej szkoły/);
    });

    it('(8) offers the first step only to a reader who holds the right, and names it to anyone else', () => {
        const cases = [
            [
                getCourseOffersEmptyDescription,
                /^Dodaj pierwszą ofertę/,
                '„Cennik i katalog kursów” na poziomie „Zarządzanie”',
            ],
            [
                getServicesEmptyDescription,
                /^Dodaj jazdy doszkalające/,
                '„Cennik i katalog kursów” na poziomie „Zarządzanie”',
            ],
            [
                getVehiclesEmptyDescription,
                /^Dodaj pojazdy szkoły/,
                '„Pojazdy” na poziomie „Zarządzanie”',
            ],
            [getDocumentsEmptyDescription, /gdy wystawisz/, null],
            [getInstallmentsEmptyDescription, /^Dodaj raty/, null],
            [
                getTheorySessionsEmptyDescription,
                /^Zaplanuj pierwsze zajęcia/,
                null,
            ],
        ] as const;
        for (const [emptyDescription, ownerCopy, label] of cases) {
            assert.match(emptyDescription(true), ownerCopy);
            const viewer = emptyDescription(false);
            assert.doesNotMatch(viewer, ownerCopy);
            assert.match(viewer, /osoba z uprawnieniem „.+”\.$/);
            if (label) assert.ok(viewer.includes(label), viewer);
        }
    });

    it('(9) points at the schedule button only when the course card shows it', () => {
        assert.match(
            getCourseLessonsEmptyDescription({
                canManageLessons: true,
                canScheduleLesson: true,
            }),
            /przyciskiem „Zaplanuj jazdę” powyżej/,
        );
        assert.match(
            getCourseLessonsEmptyDescription({
                canManageLessons: true,
                canScheduleLesson: false,
            }),
            /gdy kursant będzie mieć instruktora/,
        );
        assert.match(
            getCourseLessonsEmptyDescription({
                canManageLessons: false,
                canScheduleLesson: false,
            }),
            /„Zajęcia” na poziomie „Zarządzanie”/,
        );
    });
});
