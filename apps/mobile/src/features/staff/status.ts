import { type BadgeVariant } from '@/components/ui';

import { type StaffMember } from './api';

// The membership status in the web panel's words and tones (`membership-status.ts`),
// so a reversible suspension never reads like an ended membership.
type StaffStatusBadge = {
    label: string;
    variant: BadgeVariant;
};

export const STAFF_STATUS: Record<
    StaffMember['membershipStatus'],
    StaffStatusBadge
> = {
    active: { label: 'Aktywny', variant: 'success' },
    invited: { label: 'Zaproszony', variant: 'pending' },
    pending: { label: 'Oczekujący', variant: 'pending' },
    suspended: { label: 'Zawieszony', variant: 'warning' },
    revoked: { label: 'Dostęp zakończony', variant: 'destructive' },
};
