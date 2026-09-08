import {
    hasAnyCapability,
    type CapabilityName,
} from '@/lib/permissions/capabilities';
import { type Capabilities } from '@/lib/permissions/workPermissions';

// The sections whose summaries the school-work home can render, in one place so
// the screen skips the heavier dashboard fetch entirely when none is viewable
// without drifting from what the numbers gate. The KPI tiles this sat beside
// are gone; the question "may this person see these numbers at all" is still
// the one that decides whether to fetch.
const DASHBOARD_SUMMARY_CAPABILITIES: CapabilityName[] = [
    'students:view',
    'staff:view',
    'vehicles:view',
    'reviews:view',
];

export function canSeeDashboardSummary(capabilities: Capabilities): boolean {
    return hasAnyCapability(capabilities, DASHBOARD_SUMMARY_CAPABILITIES);
}
