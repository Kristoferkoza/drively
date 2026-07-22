import type { TabOption } from '@/components/tab-nav';

import type { SchoolPolicy } from '@/lib/work-permissions';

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
    policy: SchoolPolicy,
    definitions: SchoolTabDefinition<TKey>[],
): TabOption[] =>
    definitions
        .filter((tab) => tab.canAccess(policy))
        .map((tab) => toTabOption(schoolUuid, tab));

const canAccessTab = <TKey extends string>(
    policy: SchoolPolicy,
    definitions: SchoolTabDefinition<TKey>[],
    tab: TKey,
): boolean =>
    Boolean(
        definitions
            .find((definition) => definition.key === tab)
            ?.canAccess(policy),
    );

export const getAccessibleSchoolAreas = (policy: SchoolPolicy) =>
    schoolAreaDefinitions.filter((area) => area.canAccess(policy));

export const getAccessibleSchoolProfileTabs = (
    schoolUuid: string,
    policy: SchoolPolicy,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, policy, schoolProfileTabDefinitions);

export const getAccessibleOperationTabs = (
    schoolUuid: string,
    policy: SchoolPolicy,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, policy, schoolOperationTabDefinitions);

export const getAccessibleLessonTabs = (
    schoolUuid: string,
    policy: SchoolPolicy,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, policy, schoolLessonTabDefinitions);

export const getAccessibleStudentTabs = (
    schoolUuid: string,
    policy: SchoolPolicy,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, policy, schoolStudentTabDefinitions);

export const getAccessibleStaffTabs = (
    schoolUuid: string,
    policy: SchoolPolicy,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, policy, schoolStaffTabDefinitions);

export const getAccessibleVehicleTabs = (
    schoolUuid: string,
    policy: SchoolPolicy,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, policy, schoolVehicleTabDefinitions);

export const getAccessibleFinanceTabs = (
    schoolUuid: string,
    policy: SchoolPolicy,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, policy, schoolFinanceTabDefinitions);

export const getAccessibleQualityTabs = (
    schoolUuid: string,
    policy: SchoolPolicy,
): TabOption[] =>
    getAccessibleTabs(schoolUuid, policy, schoolQualityTabDefinitions);

export const canAccessOperationTab = (
    policy: SchoolPolicy,
    tab: SchoolOperationTabKey,
): boolean => canAccessTab(policy, schoolOperationTabDefinitions, tab);

export const canAccessLessonTab = (
    policy: SchoolPolicy,
    tab: SchoolLessonTabKey,
): boolean => canAccessTab(policy, schoolLessonTabDefinitions, tab);

export const canAccessStudentTab = (
    policy: SchoolPolicy,
    tab: SchoolStudentTabKey,
): boolean => canAccessTab(policy, schoolStudentTabDefinitions, tab);

export const canAccessStaffTab = (
    policy: SchoolPolicy,
    tab: SchoolStaffTabKey,
): boolean => canAccessTab(policy, schoolStaffTabDefinitions, tab);

export const canAccessVehicleTab = (
    policy: SchoolPolicy,
    tab: SchoolVehicleTabKey,
): boolean => canAccessTab(policy, schoolVehicleTabDefinitions, tab);

export const canAccessFinanceTab = (
    policy: SchoolPolicy,
    tab: SchoolFinanceTabKey,
): boolean => canAccessTab(policy, schoolFinanceTabDefinitions, tab);

export const canAccessQualityTab = (
    policy: SchoolPolicy,
    tab: SchoolQualityTabKey,
): boolean => canAccessTab(policy, schoolQualityTabDefinitions, tab);
