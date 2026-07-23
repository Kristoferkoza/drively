import { StatusBadge } from '@/components/entity';

import { getStaffStatusLabel, getStaffStatusVariant } from '@/lib/status/staff';

import type { StaffMember } from '../lib/schemas';

export const StaffStatusBadge = ({
    status,
}: {
    status: StaffMember['status'];
}) => (
    <StatusBadge
        label={getStaffStatusLabel(status)}
        variant={getStaffStatusVariant(status)}
    />
);
