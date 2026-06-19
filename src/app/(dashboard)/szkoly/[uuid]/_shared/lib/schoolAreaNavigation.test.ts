import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { schoolRoutes } from '@/lib/routes';
import { EMPTY_WORK_PERMISSIONS } from '@/lib/work-permissions';

import {
    getAccessibleFinanceTabs,
    getAccessibleSchoolAreas,
} from './schoolAreaNavigation';

const schoolUuid = 'school-uuid';

describe('school area navigation', () => {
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
