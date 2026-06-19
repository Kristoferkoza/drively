'use client';

import { TabNav } from '@/components/tab-nav';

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

export const SchoolProfileTabs = ({
    schoolUuid,
    permissions,
    children,
}: {
    schoolUuid: string;
    permissions: WorkPermissions;
    children: React.ReactNode;
}) => {
    const options = getAccessibleSchoolProfileTabs(schoolUuid, permissions);

    return (
        <TabNav baseHref={options[0]?.href ?? ''} options={options}>
            {children}
        </TabNav>
    );
};

export const SchoolOperationsTabs = ({
    schoolUuid,
    permissions,
    children,
}: {
    schoolUuid: string;
    permissions: WorkPermissions;
    children: React.ReactNode;
}) => {
    const options = getAccessibleOperationTabs(schoolUuid, permissions);

    return (
        <TabNav baseHref={options[0]?.href ?? ''} options={options}>
            {children}
        </TabNav>
    );
};

export const SchoolLessonsTabs = ({
    schoolUuid,
    permissions,
    children,
}: {
    schoolUuid: string;
    permissions: WorkPermissions;
    children: React.ReactNode;
}) => {
    const options = getAccessibleLessonTabs(schoolUuid, permissions);

    return (
        <TabNav baseHref={options[0]?.href ?? ''} options={options}>
            {children}
        </TabNav>
    );
};

export const SchoolStudentsTabs = ({
    schoolUuid,
    permissions,
    children,
}: {
    schoolUuid: string;
    permissions: WorkPermissions;
    children: React.ReactNode;
}) => {
    const options = getAccessibleStudentTabs(schoolUuid, permissions);

    return (
        <TabNav baseHref={options[0]?.href ?? ''} options={options}>
            {children}
        </TabNav>
    );
};

export const SchoolStaffTabs = ({
    schoolUuid,
    permissions,
    children,
}: {
    schoolUuid: string;
    permissions: WorkPermissions;
    children: React.ReactNode;
}) => {
    const options = getAccessibleStaffTabs(schoolUuid, permissions);

    return (
        <TabNav baseHref={options[0]?.href ?? ''} options={options}>
            {children}
        </TabNav>
    );
};

export const SchoolVehiclesTabs = ({
    schoolUuid,
    permissions,
    children,
}: {
    schoolUuid: string;
    permissions: WorkPermissions;
    children: React.ReactNode;
}) => {
    const options = getAccessibleVehicleTabs(schoolUuid, permissions);

    return (
        <TabNav baseHref={options[0]?.href ?? ''} options={options}>
            {children}
        </TabNav>
    );
};

export const SchoolFinancesTabs = ({
    schoolUuid,
    permissions,
    children,
}: {
    schoolUuid: string;
    permissions: WorkPermissions;
    children: React.ReactNode;
}) => {
    const options = getAccessibleFinanceTabs(schoolUuid, permissions);

    return (
        <TabNav baseHref={options[0]?.href ?? ''} options={options}>
            {children}
        </TabNav>
    );
};

export const SchoolQualityTabs = ({
    schoolUuid,
    permissions,
    children,
}: {
    schoolUuid: string;
    permissions: WorkPermissions;
    children: React.ReactNode;
}) => {
    const options = getAccessibleQualityTabs(schoolUuid, permissions);

    return (
        <TabNav baseHref={options[0]?.href ?? ''} options={options}>
            {children}
        </TabNav>
    );
};
