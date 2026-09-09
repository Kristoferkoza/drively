import {
    hasAnyCapability,
    type CapabilityName,
} from '@/lib/permissions/capabilities';
import { type Capabilities } from '@/lib/permissions/workPermissions';

// The sections whose summaries the home can render, in one place so the screen skips
// the heavier dashboard fetch when none is viewable, without drifting from what the
// numbers gate.
const DASHBOARD_SUMMARY_CAPABILITIES: CapabilityName[] = [
    'students:view',
    'staff:view',
    'vehicles:view',
    'reviews:view',
];

export function canSeeDashboardSummary(capabilities: Capabilities): boolean {
    return hasAnyCapability(capabilities, DASHBOARD_SUMMARY_CAPABILITIES);
}
