'use client';

import { TabNav } from '@/components/tab-nav';
import type { TabOption } from '@/components/tab-nav';

import type { WorkPermissions } from '@/lib/work-permissions';

import {
    getAccessibleFinanceTabs,
    getAccessibleLessonTabs,
    getAccessibleOperationTabs,
    getAccessibleQualityTabs,
    getAccessibleSchoolProfileTabs,
    getAccessibleStaffTabs,
    getAccessibleStudentTabs,
    getAccessibleVehicleTabs,
} from '../lib/schoolAreaNavigation';

type SchoolAreaTabsProps = {
    schoolUuid: string;
    permissions: WorkPermissions;
    children: React.ReactNode;
};

type SchoolAreaTabsResolver = (
    schoolUuid: string,
    permissions: WorkPermissions,
) => TabOption[];

const SchoolAreaTabs = ({
    schoolUuid,
    permissions,
    children,
    getOptions,
}: SchoolAreaTabsProps & { getOptions: SchoolAreaTabsResolver }) => {
    const options = getOptions(schoolUuid, permissions);

    return (
        <TabNav baseHref={options[0]?.href ?? ''} options={options}>
            {children}
        </TabNav>
    );
};

const createSchoolAreaTabs = (getOptions: SchoolAreaTabsResolver) => {
    const SchoolAreaTabsWrapper = (props: SchoolAreaTabsProps) => (
        <SchoolAreaTabs {...props} getOptions={getOptions} />
    );

    return SchoolAreaTabsWrapper;
};

export const SchoolProfileTabs = createSchoolAreaTabs(
    getAccessibleSchoolProfileTabs,
);
export const SchoolOperationsTabs = createSchoolAreaTabs(
    getAccessibleOperationTabs,
);
export const SchoolLessonsTabs = createSchoolAreaTabs(getAccessibleLessonTabs);
export const SchoolStudentsTabs = createSchoolAreaTabs(
    getAccessibleStudentTabs,
);
export const SchoolStaffTabs = createSchoolAreaTabs(getAccessibleStaffTabs);
export const SchoolVehiclesTabs = createSchoolAreaTabs(
    getAccessibleVehicleTabs,
);
export const SchoolFinancesTabs = createSchoolAreaTabs(
    getAccessibleFinanceTabs,
);
export const SchoolQualityTabs = createSchoolAreaTabs(getAccessibleQualityTabs);
