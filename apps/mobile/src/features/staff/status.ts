// Only a member who is not active is marked: nearly every member of a working
// school is active, so a badge on each one marked the rule. This roster still
// reads the collapsed isActive flag, while the web list names the five-state
// membershipStatus, so the two are not paired in validate-status-label-parity.mjs.
export const STAFF_STATUS = {
    INACTIVE: { label: 'Nieaktywny', variant: 'secondary' },
} as const;
