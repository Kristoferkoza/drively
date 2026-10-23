import type { TabOption } from '@/components/tab-nav';

import { isRouteDisabled } from '@/lib/feature-flags';
import type { SchoolPolicy } from '@/lib/work-permissions';
import { safeGet } from '@/utils/safe-get';

import {
    confirmsOnlyOwnLessons,
    getDefaultOperationsAreaHref,
    getDefaultSchoolProfileAreaHref,
} from './school-area-navigation-access';
import { schoolAreaPresentation } from './school-area-navigation-definitions';
import type {
    SchoolAreaDefinition,
    SchoolAreaKey,
    SchoolLessonTabKey,
    SchoolOperationTabKey,
    SchoolTabDefinition,
} from './school-area-navigation-types';
import {
    schoolProfileTabDefinitions,
    schoolQualityTabDefinitions,
    schoolStaffTabDefinitions,
    schoolVehicleTabDefinitions,
} from './school-area-tabs-school';
import {
    schoolFinanceTabDefinitions,
    schoolLessonTabDefinitions,
    schoolOperationTabDefinitions,
    schoolStudentTabDefinitions,
} from './school-area-tabs-work';

export {
    canAccessFirstLessonPlanning,
    canAccessLessonSettlements,
    canAccessOperationsHub,
    canAccessOutstandingDocs,
    canAccessSchoolWideDocuments,
    canAccessStudentOperations,
    getDefaultSchoolProfileAreaHref,
} from './school-area-navigation-access';

export { type SchoolAreaDefinition } from './school-area-navigation-types';

const toTabOption = <TKey extends string>(
    schoolSlug: string,
    tab: SchoolTabDefinition<TKey>,
): TabOption => ({
    value: tab.value,
    label: tab.label,
    icon: tab.icon,
    href: tab.href(schoolSlug),
    exact: tab.exact,
});

const getAccessibleTabs = <TKey extends string>(
    schoolSlug: string,
    policy: SchoolPolicy,
    definitions: SchoolTabDefinition<TKey>[],
): TabOption[] =>
    definitions
        .filter(
            (tab) =>
                tab.canAccess(policy) && !isRouteDisabled(tab.href(schoolSlug)),
        )
        .map((tab) => toTabOption(schoolSlug, tab));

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

// The backend registry decides which modules exist, in what order and who reaches
// them; the web adds the icon and the route. A module with no presentation here is
// skipped rather than drawn broken, and the parity test makes that loud.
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

// The tab the "Szkoła" tile lands on comes first, so a teacher's own schedule is not the last of nine.
const getAccessibleSchoolProfileTabs = (
    schoolSlug: string,
    policy: SchoolPolicy,
): TabOption[] => {
    const tabs = getAccessibleTabs(
        schoolSlug,
        policy,
        schoolProfileTabDefinitions,
    );
    const landing = getDefaultSchoolProfileAreaHref(schoolSlug, policy);
    return [
        ...tabs.filter((tab) => tab.href === landing),
        ...tabs.filter((tab) => tab.href !== landing),
    ];
};

// The landing tab comes first; an instructor's confirmation list is theirs, and says so.
const getAccessibleOperationTabs = (
    schoolSlug: string,
    policy: SchoolPolicy,
): TabOption[] => {
    const tabs = getAccessibleTabs(
        schoolSlug,
        policy,
        schoolOperationTabDefinitions,
    ).map((tab) =>
        tab.value === 'rozliczenia' && confirmsOnlyOwnLessons(policy)
            ? { ...tab, label: 'Moje jazdy do potwierdzenia' }
            : tab,
    );
    const landing = getDefaultOperationsAreaHref(schoolSlug, policy);
    return [
        ...tabs.filter((tab) => tab.href === landing),
        ...tabs.filter((tab) => tab.href !== landing),
    ];
};

export type SchoolTabArea = Exclude<SchoolAreaKey, 'messages' | 'analytics'>;

export const getAccessibleAreaTabs = (
    area: SchoolTabArea,
    schoolSlug: string,
    policy: SchoolPolicy,
): TabOption[] => {
    switch (area) {
        case 'school':
            return getAccessibleSchoolProfileTabs(schoolSlug, policy);
        case 'operations':
            return getAccessibleOperationTabs(schoolSlug, policy);
        case 'lessons':
            return getAccessibleTabs(
                schoolSlug,
                policy,
                schoolLessonTabDefinitions,
            );
        case 'students':
            return getAccessibleTabs(
                schoolSlug,
                policy,
                schoolStudentTabDefinitions,
            );
        case 'staff':
            return getAccessibleTabs(
                schoolSlug,
                policy,
                schoolStaffTabDefinitions,
            );
        case 'vehicles':
            return getAccessibleTabs(
                schoolSlug,
                policy,
                schoolVehicleTabDefinitions,
            );
        case 'finances':
            return getAccessibleTabs(
                schoolSlug,
                policy,
                schoolFinanceTabDefinitions,
            );
        case 'quality':
            return getAccessibleTabs(
                schoolSlug,
                policy,
                schoolQualityTabDefinitions,
            );
        default: {
            const unhandled: never = area;
            return unhandled;
        }
    }
};

export const canAccessOperationTab = (
    policy: SchoolPolicy,
    tab: SchoolOperationTabKey,
): boolean => canAccessTab(policy, schoolOperationTabDefinitions, tab);

export const canAccessLessonTab = (
    policy: SchoolPolicy,
    tab: SchoolLessonTabKey,
): boolean => canAccessTab(policy, schoolLessonTabDefinitions, tab);
