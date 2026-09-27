// Only an inactive member is marked, since nearly everyone is active. This roster reads
// the collapsed isActive flag while the web names five states, so the two are not paired.
export const STAFF_STATUS = {
    INACTIVE: { label: 'Nieaktywny', variant: 'secondary' },
} as const;
