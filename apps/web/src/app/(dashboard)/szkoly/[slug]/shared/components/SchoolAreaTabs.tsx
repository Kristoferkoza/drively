'use client';

import { TabNav } from '@/components/tab-nav';
import type { TabOption } from '@/components/tab-nav';

import type { SchoolPolicy } from '@/lib/work-permissions';

import {
    getAccessibleFinanceTabs,
    getAccessibleLessonTabs,
    getAccessibleOperationTabs,
    getAccessibleQualityTabs,
    getAccessibleSchoolProfileTabs,
    getAccessibleStaffTabs,
    getAccessibleStudentTabs,
    getAccessibleVehicleTabs,
} from '../lib/school-area-navigation';

type SchoolAreaTabsProps = {
    schoolSlug: string;
    policy: SchoolPolicy;
    /** Waiting work per tab, keyed by the tab's URL segment. */
    badges?: Partial<Record<string, number>>;
    children: React.ReactNode;
};

type SchoolAreaTabsResolver = (
    schoolSlug: string,
    policy: SchoolPolicy,
) => TabOption[];

const SchoolAreaTabs = ({
    schoolSlug,
    policy,
    badges,
    children,
    getOptions,
    ariaLabel,
}: SchoolAreaTabsProps & {
    getOptions: SchoolAreaTabsResolver;
    ariaLabel: string;
}) => {
    const options = getOptions(schoolSlug, policy).map((option) => ({
        ...option,
        badge: badges?.[option.value],
    }));

    return (
        <TabNav
            baseHref={options[0]?.href ?? ''}
            options={options}
            ariaLabel={ariaLabel}
        >
            {children}
        </TabNav>
    );
};

const createSchoolAreaTabs = (
    getOptions: SchoolAreaTabsResolver,
    ariaLabel: string,
) => {
    const SchoolAreaTabsWrapper = (props: SchoolAreaTabsProps) => (
        <SchoolAreaTabs
            {...props}
            getOptions={getOptions}
            ariaLabel={ariaLabel}
        />
    );

    return SchoolAreaTabsWrapper;
};

export const SchoolProfileTabs = createSchoolAreaTabs(
    getAccessibleSchoolProfileTabs,
    'Zakładki: Szkoła',
);
export const SchoolOperationsTabs = createSchoolAreaTabs(
    getAccessibleOperationTabs,
    'Zakładki: Operacje',
);
export const SchoolLessonsTabs = createSchoolAreaTabs(
    getAccessibleLessonTabs,
    'Zakładki: Lekcje',
);
export const SchoolStudentsTabs = createSchoolAreaTabs(
    getAccessibleStudentTabs,
    'Zakładki: Kursanci',
);
export const SchoolStaffTabs = createSchoolAreaTabs(
    getAccessibleStaffTabs,
    'Zakładki: Pracownicy',
);
export const SchoolVehiclesTabs = createSchoolAreaTabs(
    getAccessibleVehicleTabs,
    'Zakładki: Pojazdy',
);
export const SchoolFinancesTabs = createSchoolAreaTabs(
    getAccessibleFinanceTabs,
    'Zakładki: Finanse',
);
export const SchoolQualityTabs = createSchoolAreaTabs(
    getAccessibleQualityTabs,
    'Zakładki: Opinie i jakość',
);
