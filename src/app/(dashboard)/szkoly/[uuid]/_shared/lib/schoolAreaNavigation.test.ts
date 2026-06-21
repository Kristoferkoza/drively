import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { schoolRoutes } from '@/lib/routes';
import { EMPTY_WORK_PERMISSIONS } from '@/lib/work-permissions';

import {
    getAccessibleFinanceTabs,
    getAccessibleSchoolAreas,
    getAccessibleSchoolProfileTabs,
} from './schoolAreaNavigation';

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

    it('opens the calendar when school settings are unavailable for an instructor', () => {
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
            schoolRoutes.schoolCalendar.format({ schoolUuid }),
        );
        assert.deepEqual(
            schoolTabs.map((tab) => tab.value),
            [
                'kalendarz',
                'ogloszenia',
                'moj-grafik',
                'urlopy',
                'dodatkowa-dostepnosc',
            ],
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
