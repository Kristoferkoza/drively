import {
    hasAnyCapability,
    type CapabilityName,
} from '@/lib/permissions/capabilities';
import { type Capabilities } from '@/lib/permissions/workPermissions';

// The sections whose summaries the school-work home can render. Single source of
// truth so the screen can skip the heavier dashboard fetch entirely when none is
// viewable (a pure instructor) without drifting from what the numbers gate.
//
// This used to live beside a wall of KPI tiles (`DashboardSummary`). The tiles
// are gone: they were the pattern the learner feed had already replaced, and a
// tile telling a manager how they are doing is not what they opened the app to
// read. The gate outlived them, because the question "may this person see these
// numbers at all" is still the one that decides whether to fetch.
const DASHBOARD_SUMMARY_CAPABILITIES: CapabilityName[] = [
    'students:view',
    'staff:view',
    'vehicles:view',
    'reviews:view',
];

export function canSeeDashboardSummary(capabilities: Capabilities): boolean {
    return hasAnyCapability(capabilities, DASHBOARD_SUMMARY_CAPABILITIES);
}
