import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getAccessibleFinanceTabs,
    getAccessibleLessonTabs,
    getAccessibleSchoolAreas,
    getAccessibleSchoolProfileTabs,
} from '@/app/(dashboard)/szkoly/[uuid]/_shared/lib/schoolAreaNavigation';
import { schoolRoutes } from '@/lib/routes';

import { buildSchoolPolicy } from '../../helpers/schoolPolicy';

const schoolUuid = 'school-uuid';

describe('school area navigation', () => {
    it('opens school data as the default school area tab for settings staff', () => {
        const policy = buildSchoolPolicy(['settings:view'], {
            canViewSchoolSettings: true,
        });

        const schoolArea = getAccessibleSchoolAreas(policy).find(
            (area) => area.key === 'school',
        );
        const schoolTabs = getAccessibleSchoolProfileTabs(schoolUuid, policy);

        assert.ok(schoolArea);
        assert.equal(
            schoolArea.href(schoolUuid, policy),
            schoolRoutes.schoolData.format({ schoolUuid }),
        );
        assert.deepEqual(
            schoolTabs.map((tab) => tab.value),
            ['dane', 'organizacja', 'preferencje', 'ogloszenia'],
        );
    });

    it('opens my schedule when school settings are unavailable for an instructor', () => {
        const policy = buildSchoolPolicy(['lessons:view'], {
            canTeachLessons: true,
        });

        const schoolArea = getAccessibleSchoolAreas(policy).find(
            (area) => area.key === 'school',
        );
        const schoolTabs = getAccessibleSchoolProfileTabs(schoolUuid, policy);

        assert.ok(schoolArea);
        assert.equal(
            schoolArea.href(schoolUuid, policy),
            schoolRoutes.mySchedule.format({ schoolUuid }),
        );
        assert.deepEqual(
            schoolTabs.map((tab) => tab.value),
            ['ogloszenia', 'moj-grafik'],
        );
    });

    it('adds instructor calendar to the lessons area without today and tomorrow tabs', () => {
        const policy = buildSchoolPolicy(['lessons:view']);

        const lessonTabs = getAccessibleLessonTabs(schoolUuid, policy);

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
        const policy = buildSchoolPolicy(['finances:view']);

        const financeArea = getAccessibleSchoolAreas(policy).find(
            (area) => area.key === 'finances',
        );

        assert.ok(financeArea);
        assert.equal(
            financeArea.href(schoolUuid, policy),
            schoolRoutes.finances.format({ schoolUuid }),
        );
    });

    it('opens the offer tab for staff with pricing access only', () => {
        const policy = buildSchoolPolicy(['pricing:view']);

        const financeArea = getAccessibleSchoolAreas(policy).find(
            (area) => area.key === 'finances',
        );
        const financeTabs = getAccessibleFinanceTabs(schoolUuid, policy);

        assert.ok(financeArea);
        assert.equal(
            financeArea.href(schoolUuid, policy),
            schoolRoutes.financeOffer.format({ schoolUuid }),
        );
        assert.deepEqual(
            financeTabs.map((tab) => tab.value),
            ['oferta'],
        );
    });

    it('hides an area whose capability the backend stopped emitting', () => {
        // Fail-closed: an unknown or missing capability is never a grant, so a
        // renamed backend module hides its tile instead of exposing it.
        const areas = getAccessibleSchoolAreas(buildSchoolPolicy([])).map(
            (area) => area.key,
        );

        assert.deepEqual(areas, ['school']);
    });
});
