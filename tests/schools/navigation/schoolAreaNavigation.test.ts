import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { schoolRoutes } from '@/lib/routes';
import { EMPTY_WORK_PERMISSIONS } from '@/lib/work-permissions';

import {
    getAccessibleFinanceTabs,
    getAccessibleLessonTabs,
    getAccessibleSchoolAreas,
    getAccessibleSchoolProfileTabs,
} from '@/app/(dashboard)/szkoly/[uuid]/_shared/lib/schoolAreaNavigation';

const schoolUuid = 'school-uuid';

describe('school area navigation', () => {
    it('opens school data as the default school area tab for settings staff', () => {
        const permissions = {
            ...EMPTY_WORK_PERMISSIONS,
            canViewSchoolSettings: true,
        };

        const schoolArea = getAccessibleSchoolAreas(permissions).find(
            (area) => area.key === 'school',
        );
        const schoolTabs = getAccessibleSchoolProfileTabs(
            schoolUuid,
            permissions,
        );

        assert.ok(schoolArea);
        assert.equal(
            schoolArea.href(schoolUuid, permissions),
            schoolRoutes.schoolData.format({ schoolUuid }),
        );
        assert.deepEqual(
            schoolTabs.map((tab) => tab.value),
            ['dane', 'organizacja', 'preferencje', 'ogloszenia'],
        );
    });

    it('opens my schedule when school settings are unavailable for an instructor', () => {
        const permissions = {
            ...EMPTY_WORK_PERMISSIONS,
            canTeachLessons: true,
        };

        const schoolArea = getAccessibleSchoolAreas(permissions).find(
            (area) => area.key === 'school',
        );
        const schoolTabs = getAccessibleSchoolProfileTabs(
            schoolUuid,
            permissions,
        );

        assert.ok(schoolArea);
        assert.equal(
            schoolArea.href(schoolUuid, permissions),
            schoolRoutes.mySchedule.format({ schoolUuid }),
        );
        assert.deepEqual(
            schoolTabs.map((tab) => tab.value),
            ['ogloszenia', 'moj-grafik', 'urlopy', 'dodatkowa-dostepnosc'],
        );
    });

    it('adds instructor calendar to the lessons area without today and tomorrow tabs', () => {
        const permissions = {
            ...EMPTY_WORK_PERMISSIONS,
            canViewLessons: true,
        };

        const lessonTabs = getAccessibleLessonTabs(schoolUuid, permissions);

        assert.deepEqual(
            lessonTabs.map((tab) => tab.value),
            ['', 'nadchodzace', 'kalendarz', 'przeszle'],
        );
        assert.equal(
            lessonTabs.find((tab) => tab.value === 'kalendarz')?.href,
            schoolRoutes.lessonCalendar.format({ schoolUuid }),
        );
    });

    it('opens the finance overview for staff with finance access', () => {
        const permissions = {
            ...EMPTY_WORK_PERMISSIONS,
            canViewFinances: true,
        };

        const financeArea = getAccessibleSchoolAreas(permissions).find(
            (area) => area.key === 'finances',
        );

        assert.ok(financeArea);
        assert.equal(
            financeArea.href(schoolUuid, permissions),
            schoolRoutes.finances.format({ schoolUuid }),
        );
    });

    it('opens the offer tab for staff with pricing access only', () => {
        const permissions = {
            ...EMPTY_WORK_PERMISSIONS,
            canViewPricing: true,
        };

        const financeArea = getAccessibleSchoolAreas(permissions).find(
            (area) => area.key === 'finances',
        );
        const financeTabs = getAccessibleFinanceTabs(schoolUuid, permissions);

        assert.ok(financeArea);
        assert.equal(
            financeArea.href(schoolUuid, permissions),
            schoolRoutes.financeOffer.format({ schoolUuid }),
        );
        assert.deepEqual(
            financeTabs.map((tab) => tab.value),
            ['oferta'],
        );
    });
});
