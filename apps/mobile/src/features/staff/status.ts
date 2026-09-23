// Only a member who is not active is marked: nearly every member of a working
// school is active, so a badge on each one marked the rule. Parity with web
// lib/status/staff.ts, pinned by validate-status-label-parity.mjs; the active
// half of that map has no reader here, so it is not copied.
export const STAFF_STATUS = {
    INACTIVE: { label: 'Nieaktywny', variant: 'secondary' },
} as const;
