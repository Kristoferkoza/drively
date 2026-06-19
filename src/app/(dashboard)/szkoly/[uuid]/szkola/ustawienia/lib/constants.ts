import { Building2, Calendar, FileText, Settings } from 'lucide-react';

import type { TabOption } from '@/components/tab-nav';

import {
    hasPermissionGroup,
    type WorkPermissions,
} from '@/lib/work-permissions';

export type SchoolSettingsTabValue =
    | 'dane'
    | 'dostepnosc'
    | 'organizacja'
    | 'preferencje';

interface SchoolSettingsTabOption extends TabOption {
    value: SchoolSettingsTabValue;
}

/**
 * Available tabs for the school settings view.
 *
 * Tab overview:
 * - `dane`:
 *   Contains the school's general information, such as name, description,
 *   contact details, address, and other basic profile data.
 *
 * - `dostepnosc`:
 *   Contains the school's working hours and availability settings,
 *   such as opening days, opening hours, and exceptions in the schedule.
 *
 * - `organizacja`:
 *   Contains the school's organizational setup, such as course categories,
 *   training structure, instructors, vehicles, locations, and operational rules.
 *
 * - `preferencje`:
 *   Contains configurable school-level preferences, such as default behaviors,
 *   visibility settings, and other internal configuration options.
 */
export const tabOptions: SchoolSettingsTabOption[] = [
    { value: 'dane', label: 'Dane', icon: FileText },
    { value: 'dostepnosc', label: 'Godziny pracy', icon: Calendar },
    { value: 'organizacja', label: 'Organizacja', icon: Building2 },
    { value: 'preferencje', label: 'Preferencje', icon: Settings },
];

export const getSchoolSettingsTabOptions = (
    permissions: WorkPermissions,
): SchoolSettingsTabOption[] =>
    tabOptions.filter((option) => {
        if (option.value === 'dostepnosc') {
            return hasPermissionGroup(permissions, 'schoolAvailabilityManage');
        }

        return hasPermissionGroup(permissions, 'schoolSettingsView');
    });

export const getSchoolSettingsTabValues = (
    permissions: WorkPermissions,
): SchoolSettingsTabValue[] =>
    getSchoolSettingsTabOptions(permissions).map((option) => option.value);

export const getSchoolSettingsTabOptionsByValues = (
    tabValues: readonly SchoolSettingsTabValue[],
): SchoolSettingsTabOption[] => {
    const allowedValues = new Set(tabValues);

    return tabOptions.filter((option) => allowedValues.has(option.value));
};
