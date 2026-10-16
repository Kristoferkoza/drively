import type { TabOption } from '@/components/tab-nav';

import type { SchoolPolicy } from '@/lib/work-permissions';
import { safeGet } from '@/utils/safe-get';

import type { DeniedRequirement } from './area-denial';
import {
    getAccessibleFinanceTabs,
    getAccessibleLessonTabs,
    getAccessibleOperationTabs,
    getAccessibleSchoolAreas,
    getAccessibleSchoolProfileTabs,
    getAccessibleStaffTabs,
    getAccessibleStudentTabs,
} from './school-area-navigation';

const AREA_TABS = {
    finances: getAccessibleFinanceTabs,
    lessons: getAccessibleLessonTabs,
    operations: getAccessibleOperationTabs,
    school: getAccessibleSchoolProfileTabs,
    staff: getAccessibleStaffTabs,
    students: getAccessibleStudentTabs,
};

// The area a refusal sends the reader on to, and the tab when it is not the area's first
// open one. A requirement left out here keeps the way back to the school centre.
const DENIAL_BACKS: Partial<
    Record<DeniedRequirement, [keyof typeof AREA_TABS, string?]>
> = {
    'students:manage': ['students'],
    'documents:view': ['students'],
    'exams:view': ['students'],
    'staff:manage': ['staff'],
    'pricing:view': ['finances'],
    'finances:view': ['finances'],
    'settings:view': ['school'],
    'action:view_lesson_documentation': ['lessons'],
    'section:school-calendar': ['lessons', 'kalendarz'],
    'section:lesson-calendar': ['lessons'],
    'tab:finances:payments': ['finances'],
    'tab:finances:settlements': ['finances'],
    'tab:finances:instructors': ['finances'],
    'tab:finances:orders': ['finances'],
    'section:operations-inbox': ['operations'],
    'tab:operations:queue': ['operations'],
    'tab:operations:proposals': ['operations'],
    'tab:operations:first-lesson': ['operations'],
    'tab:operations:lesson-settlements': ['operations'],
    'tab:operations:tasks': ['operations'],
    'tab:operations:inquiries': ['operations'],
    'tab:operations:authority-reports': ['operations'],
    'tab:operations:register': ['operations'],
    'tab:operations:school-wide': ['operations'],
};

/** The tab a refusal leads to, or null when the reader opens none of its area. */
export const resolveDenialBack = (
    requirement: DeniedRequirement,
    schoolSlug: string,
    policy: SchoolPolicy,
): TabOption | null => {
    const back = safeGet(DENIAL_BACKS, requirement);
    if (!back) return null;
    const [area, tab] = back;
    // The tabs answer for their own permission only; the module has to be on the menu too.
    if (!getAccessibleSchoolAreas(policy).some((entry) => entry.key === area)) {
        return null;
    }
    const tabs = safeGet(AREA_TABS, area)?.(schoolSlug, policy) ?? [];
    return tabs.find((option) => !tab || option.value === tab) ?? null;
};
