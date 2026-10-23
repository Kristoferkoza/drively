import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import {
    getAccessibleAreaTabs,
    getAccessibleSchoolAreas,
} from '@/app/(dashboard)/szkoly/[slug]/shared/lib/school-area-navigation';
import { schoolRoutes } from '@/lib/routes';

import { buildSchoolPolicy } from '../../helpers/school-policy';

const schoolSlug = 'school-uuid';
const originalMarketplace = process.env.NEXT_PUBLIC_FEATURE_MARKETPLACE;

afterEach(() => {
    if (originalMarketplace === undefined)
        delete process.env.NEXT_PUBLIC_FEATURE_MARKETPLACE;
    else process.env.NEXT_PUBLIC_FEATURE_MARKETPLACE = originalMarketplace;
});

describe('school area navigation', () => {
    it('opens school data as the default school area tab for settings staff', () => {
        const policy = buildSchoolPolicy(
            ['settings:view'],
            { canViewSchoolSettings: true },
            ['school'],
        );

        const schoolArea = getAccessibleSchoolAreas(policy).find(
            (area) => area.key === 'school',
        );
        const schoolTabs = getAccessibleAreaTabs('school', schoolSlug, policy);

        assert.ok(schoolArea);
        assert.equal(
            schoolArea.href(schoolSlug, policy),
            schoolRoutes.schoolData.format({ schoolSlug }),
        );
        assert.deepEqual(
            schoolTabs.map((tab) => tab.value),
            [
                'dane',
                'zdjecia',
                'oddzialy',
                'organizacja',
                'preferencje',
                'ogloszenia',
            ],
        );
    });

    it('opens my schedule when school settings are unavailable for an instructor', () => {
        const policy = buildSchoolPolicy(
            ['lessons:view'],
            { canTeachLessons: true },
            ['school'],
        );

        const schoolArea = getAccessibleSchoolAreas(policy).find(
            (area) => area.key === 'school',
        );
        const schoolTabs = getAccessibleAreaTabs('school', schoolSlug, policy);

        assert.ok(schoolArea);
        assert.equal(
            schoolArea.href(schoolSlug, policy),
            schoolRoutes.mySchedule.format({ schoolSlug }),
        );
        assert.deepEqual(
            schoolTabs.map((tab) => tab.value),
            ['moj-grafik', 'ogloszenia'],
        );
    });

    it('opens my schedule first for an instructor who can view but not edit school settings', () => {
        const policy = buildSchoolPolicy(
            ['lessons:view', 'settings:view'],
            { canTeachLessons: true, canViewSchoolSettings: true },
            ['school'],
        );

        const schoolArea = getAccessibleSchoolAreas(policy).find(
            (area) => area.key === 'school',
        );
        const schoolTabs = getAccessibleAreaTabs('school', schoolSlug, policy);

        assert.equal(
            schoolArea?.href(schoolSlug, policy),
            schoolRoutes.mySchedule.format({ schoolSlug }),
        );
        assert.equal(schoolTabs[0]?.value, 'moj-grafik');
    });

    it('opens school data first for a settings editor who also teaches', () => {
        const policy = buildSchoolPolicy(
            ['lessons:view', 'settings:view'],
            { canTeachLessons: true, canEditSchoolSettings: true },
            ['school'],
        );

        const schoolArea = getAccessibleSchoolAreas(policy).find(
            (area) => area.key === 'school',
        );

        assert.equal(
            schoolArea?.href(schoolSlug, policy),
            schoolRoutes.schoolData.format({ schoolSlug }),
        );
        assert.equal(
            getAccessibleAreaTabs('school', schoolSlug, policy)[0]?.value,
            'dane',
        );
    });

    it('keeps an office member who manages availability but does not teach on the school working hours', () => {
        const policy = buildSchoolPolicy(
            ['lessons:view'],
            { canManageAvailability: true },
            ['school'],
        );

        const schoolArea = getAccessibleSchoolAreas(policy).find(
            (area) => area.key === 'school',
        );

        assert.equal(
            schoolArea?.href(schoolSlug, policy),
            schoolRoutes.schoolWorkingHours.format({ schoolSlug }),
        );
    });

    it('adds instructor calendar to the lessons area without today and tomorrow tabs', () => {
        const policy = buildSchoolPolicy(['lessons:view']);

        const lessonTabs = getAccessibleAreaTabs('lessons', schoolSlug, policy);

        assert.deepEqual(
            lessonTabs.map((tab) => tab.value),
            ['', 'nadchodzace', 'kalendarz', 'przeszle'],
        );
        assert.equal(
            lessonTabs.find((tab) => tab.value === 'kalendarz')?.href,
            schoolRoutes.lessonCalendar.format({ schoolSlug }),
        );
    });

    it('opens the finance overview for staff with finance access', () => {
        const policy = buildSchoolPolicy(['finances:view'], {}, ['finances']);

        const financeArea = getAccessibleSchoolAreas(policy).find(
            (area) => area.key === 'finances',
        );

        assert.ok(financeArea);
        assert.equal(
            financeArea.href(schoolSlug, policy),
            schoolRoutes.finances.format({ schoolSlug }),
        );
    });

    it('opens the price list for staff with pricing access only', () => {
        const policy = buildSchoolPolicy(['pricing:view'], {}, ['finances']);

        const financeArea = getAccessibleSchoolAreas(policy).find(
            (area) => area.key === 'finances',
        );
        const financeTabs = getAccessibleAreaTabs(
            'finances',
            schoolSlug,
            policy,
        );

        assert.ok(financeArea);
        assert.equal(
            financeArea.href(schoolSlug, policy),
            schoolRoutes.pricing.format({ schoolSlug }),
        );
        assert.deepEqual(
            financeTabs.map((tab) => tab.value),
            ['cennik', 'uslugi'],
        );
    });

    it('lists what the school sells next to the money tabs, not under one of them', () => {
        process.env.NEXT_PUBLIC_FEATURE_MARKETPLACE = 'true';
        const policy = buildSchoolPolicy(
            ['finances:view', 'pricing:view'],
            {},
            ['finances'],
        );

        assert.deepEqual(
            getAccessibleAreaTabs('finances', schoolSlug, policy).map(
                (tab) => tab.value,
            ),
            [
                '',
                'platnosci',
                'rozliczenia',
                'instruktorzy',
                'cennik',
                'uslugi',
                'zamowienia',
            ],
        );
    });

    it('drops the payouts tab while the marketplace is off', () => {
        delete process.env.NEXT_PUBLIC_FEATURE_MARKETPLACE;
        const policy = buildSchoolPolicy(
            ['finances:view', 'pricing:view'],
            {},
            ['finances'],
        );

        const tabs = getAccessibleAreaTabs('finances', schoolSlug, policy).map(
            (tab) => tab.value,
        );

        assert.equal(tabs.includes('rozliczenia'), false);
        assert.ok(tabs.includes('instruktorzy'));
    });

    it('draws the tiles the backend sent, in the order it sent them', () => {
        // Composition and order are the backend registry's answer;
        // the web only adds the icon and the route.
        const policy = buildSchoolPolicy([], {}, [
            'school',
            'lessons',
            'finances',
        ]);

        assert.deepEqual(
            getAccessibleSchoolAreas(policy).map((area) => area.key),
            ['school', 'lessons', 'finances'],
        );
        assert.deepEqual(getAccessibleSchoolAreas(buildSchoolPolicy()), []);
    });

    it('draws every module the backend sent, however many there are', () => {
        // Nothing between the payload and the tiles may drop entries:
        // a hardcoded cap once swallowed a module with every test green.
        const keys = [
            'school',
            'operations',
            'lessons',
            'students',
            'messages',
            'staff',
            'vehicles',
            'finances',
            'quality',
            'analytics',
        ];

        assert.equal(
            getAccessibleSchoolAreas(buildSchoolPolicy([], {}, keys)).length,
            keys.length,
        );
    });

    it('skips a module this build has no presentation for', () => {
        // A newer backend module must not render as a broken tile;
        // the parity test is what makes the gap loud.
        const policy = buildSchoolPolicy([], {}, ['lessons', 'teoria']);

        assert.deepEqual(
            getAccessibleSchoolAreas(policy).map((area) => area.key),
            ['lessons'],
        );
    });
});

describe('the documents that are one per centre (QA-29)', () => {
    // The backend answers the reach question with the endpoint's own gate.
    const manager = (canOpenSchoolWideDocuments: boolean) =>
        buildSchoolPolicy(
            ['students:manage', 'students:view'],
            { canManageStudents: true },
            ['operations'],
            canOpenSchoolWideDocuments,
        );

    it('shows the register and the authority reports when the backend allows them', () => {
        const tabs = getAccessibleAreaTabs(
            'operations',
            schoolSlug,
            manager(true),
        ).map((tab) => tab.value);

        assert.ok(tabs.includes('ksiazka-ewidencji'));
        assert.ok(tabs.includes('zgloszenia'));
    });

    it('hides both when the backend refuses them, and keeps the rest of the hub', () => {
        const tabs = getAccessibleAreaTabs(
            'operations',
            schoolSlug,
            manager(false),
        ).map((tab) => tab.value);

        assert.ok(!tabs.includes('ksiazka-ewidencji'));
        assert.ok(!tabs.includes('zgloszenia'));
        assert.ok(tabs.includes('zadania'));
    });
});

describe('operations for someone who cannot view the team', () => {
    // The backend gives the operations inbox only with staff:view (AUD-70).
    const instructor = buildSchoolPolicy(
        ['lessons:view'],
        { canTeachLessons: true },
        ['operations'],
    );
    const office = buildSchoolPolicy(
        ['lessons:view', 'lessons:manage', 'staff:view'],
        { canManageLessons: true, canViewStaff: true },
        ['operations'],
    );

    it('lands an instructor on their own lessons to confirm, first and named as theirs', () => {
        const area = getAccessibleSchoolAreas(instructor).find(
            (item) => item.key === 'operations',
        );
        const tabs = getAccessibleAreaTabs(
            'operations',
            schoolSlug,
            instructor,
        );

        assert.equal(
            area?.href(schoolSlug, instructor),
            schoolRoutes.operationsTab.format({
                schoolSlug,
                tab: 'rozliczenia',
            }),
        );
        assert.equal(tabs[0]?.value, 'rozliczenia');
        assert.equal(tabs[0]?.label, 'Moje jazdy do potwierdzenia');
        assert.ok(
            !tabs.some((tab) => tab.value === '' || tab.value === 'skrzynka'),
        );
    });

    it('keeps the to-do and inbox tabs for staff who can view the team', () => {
        const area = getAccessibleSchoolAreas(office).find(
            (item) => item.key === 'operations',
        );
        const tabs = getAccessibleAreaTabs('operations', schoolSlug, office);

        assert.equal(
            area?.href(schoolSlug, office),
            schoolRoutes.operations.format({ schoolSlug }),
        );
        assert.ok(tabs.some((tab) => tab.value === ''));
        assert.ok(tabs.some((tab) => tab.value === 'skrzynka'));
        assert.equal(
            tabs.find((tab) => tab.value === 'rozliczenia')?.label,
            'Jazdy do potwierdzenia',
        );
    });
});
