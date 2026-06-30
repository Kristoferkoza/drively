import type { TabOption } from '@/components/tab-nav';

import type { WorkPermissions } from '@/lib/work-permissions';

import {
    schoolAreaDefinitions,
    schoolFinanceTabDefinitions,
    schoolLessonTabDefinitions,
    schoolOperationTabDefinitions,
    schoolProfileTabDefinitions,
    schoolQualityTabDefinitions,
    schoolStaffTabDefinitions,
    schoolStudentTabDefinitions,
    schoolVehicleTabDefinitions,
} from './schoolAreaNavigationDefinitions';
import type {
    SchoolFinanceTabKey,
    SchoolLessonTabKey,
    SchoolOperationTabKey,
    SchoolQualityTabKey,
    SchoolStaffTabKey,
    SchoolStudentTabKey,
    SchoolTabDefinition,
    SchoolVehicleTabKey,
} from './schoolAreaNavigationTypes';

export {
    canAccessFinanceArea,
    canAccessFinanceOffer,
    canAccessFirstLessonPlanning,
    canAccessLessonArea,
    canAccessLessonSettlements,
    canAccessMyAvailability,
    canAccessOutstandingDocs,
    canAccessPendingStaffRequests,
    canAccessQualityArea,
    canAccessSchoolCalendar,
    canAccessSchoolOperations,
    canAccessSchoolProfileArea,
    canAccessSchoolSettings,
    canAccessSchoolWorkingHours,
    canAccessStaffArea,
    canAccessStudentArea,
    canAccessStudentDocuments,
    canAccessStudentExams,
    canAccessStudentList,
    canAccessStudentOperations,
    canAccessVehicleArea,
    canAccessWaitingInstructorQueue,
    getDefaultSchoolProfileAreaHref,
} from './schoolAreaNavigationAccess';
export {
    schoolAreaDefinitions,
    schoolFinanceTabDefinitions,
    schoolLessonTabDefinitions,
    schoolOperationTabDefinitions,
    schoolProfileTabDefinitions,
    schoolQualityTabDefinitions,
    schoolStaffTabDefinitions,
    schoolStudentTabDefinitions,
    schoolVehicleTabDefinitions,
} from './schoolAreaNavigationDefinitions';
export {
    type SchoolAreaDefinition,
    type SchoolAreaKey,
    type SchoolFinanceTabDefinition,
    type SchoolFinanceTabKey,
    type SchoolLessonTabDefinition,
    type SchoolLessonTabKey,
    type SchoolOperationTabDefinition,
    type SchoolOperationTabKey,
    type SchoolProfileTabDefinition,
    type SchoolProfileTabKey,
    type SchoolQualityTabDefinition,
    type SchoolQualityTabKey,
    type SchoolStaffTabDefinition,
    type SchoolStaffTabKey,
    type SchoolStudentTabDefinition,
    type SchoolStudentTabKey,
    type SchoolTabDefinition,
    type SchoolVehicleTabDefinition,
    type SchoolVehicleTabKey,
} from './schoolAreaNavigationTypes';

const toTabOption = <TKey extends string>(
    schoolUuid: string,
    tab: SchoolTabDefinition<TKey>,
): TabOption => ({
    value: tab.value,
    label: tab.label,
    icon: tab.icon,
    href: tab.href(schoolUuid),
    exact: tab.exact,
});

const getAccessibleTabs = <TKey extends string>(
    schoolUuid: string,
    permissions: WorkPermissions,
    definitions: SchoolTabDefinition<TKey>[],
): TabOption[] =>
    definitions
        .filter((tab) => tab.canAccess(permissions))
        .map((tab) => toTabOption(schoolUuid, tab));

const canAccessTab = <TKey extends string>(
    permissions: WorkPermissions,
    definitions: SchoolTabDefinition<TKey>[],
    tab: TKey,
): boolean =>
    Boolean(
        definitions
            .find((definition) => definition.key === tab)
            ?.canAccess(permissions),
    );

export const getAccessibleSchoolAreas = (permissions: WorkPermissions) =>
    schoolAreaDefinitions.filter((area) => area.canAccess(permissions));

export const getAccessibleSchoolProfileTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, permissions, schoolProfileTabDefinitions);

export const getAccessibleOperationTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, permissions, schoolOperationTabDefinitions);

export const getAccessibleLessonTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, permissions, schoolLessonTabDefinitions);

export const getAccessibleStudentTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, permissions, schoolStudentTabDefinitions);

export const getAccessibleStaffTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, permissions, schoolStaffTabDefinitions);

export const getAccessibleVehicleTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, permissions, schoolVehicleTabDefinitions);

export const getAccessibleFinanceTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, permissions, schoolFinanceTabDefinitions);

export const getAccessibleQualityTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, permissions, schoolQualityTabDefinitions);

export const canAccessOperationTab = (
    permissions: WorkPermissions,
    tab: SchoolOperationTabKey,
): boolean => canAccessTab(permissions, schoolOperationTabDefinitions, tab);

export const canAccessLessonTab = (
    permissions: WorkPermissions,
    tab: SchoolLessonTabKey,
): boolean => canAccessTab(permissions, schoolLessonTabDefinitions, tab);

export const canAccessStudentTab = (
    permissions: WorkPermissions,
    tab: SchoolStudentTabKey,
): boolean => canAccessTab(permissions, schoolStudentTabDefinitions, tab);

export const canAccessStaffTab = (
    permissions: WorkPermissions,
    tab: SchoolStaffTabKey,
): boolean => canAccessTab(permissions, schoolStaffTabDefinitions, tab);

export const canAccessVehicleTab = (
    permissions: WorkPermissions,
    tab: SchoolVehicleTabKey,
): boolean => canAccessTab(permissions, schoolVehicleTabDefinitions, tab);

export const canAccessFinanceTab = (
    permissions: WorkPermissions,
    tab: SchoolFinanceTabKey,
): boolean => canAccessTab(permissions, schoolFinanceTabDefinitions, tab);

export const canAccessQualityTab = (
    permissions: WorkPermissions,
    tab: SchoolQualityTabKey,
): boolean => canAccessTab(permissions, schoolQualityTabDefinitions, tab);
