import type { TabOption } from '@/components/tab-nav';

import type { SchoolPolicy } from '@/lib/work-permissions';
import { safeGet } from '@/utils/safeGet';

import {
    schoolAreaPresentation,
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
    SchoolAreaDefinition,
    SchoolAreaKey,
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
    canAccessOperationsHub,
    canAccessSchoolProfileArea,
    canAccessSchoolSettings,
    canAccessSchoolWorkingHours,
    canAccessStaffArea,
    canAccessStudentDocuments,
    canAccessStudentExams,
    canAccessStudentList,
    canAccessStudentOperations,
    canAccessVehicleArea,
    canAccessWaitingInstructorQueue,
    getDefaultSchoolProfileAreaHref,
} from './schoolAreaNavigationAccess';
export {
    schoolAreaPresentation,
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

// SHELL-01: the backend registry decides which modules exist, in what order and
// who reaches them; the web adds the icon and the route. A module the payload
// carries but this build has no presentation for is skipped rather than drawn
// broken — the backend↔web↔mobile parity test is what makes that loud.
export const getAccessibleSchoolAreas = (
    policy: SchoolPolicy,
): SchoolAreaDefinition[] =>
    policy.modules
        .filter((module) => module.platforms.includes('web'))
        .map((module) => {
            const presentation = safeGet(
                schoolAreaPresentation,
                module.key as SchoolAreaKey,
            );
            if (!presentation) return null;

            return {
                key: module.key as SchoolAreaKey,
                title: module.label,
                description: module.description,
                ...presentation,
            };
        })
        .filter((area) => area !== null);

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
