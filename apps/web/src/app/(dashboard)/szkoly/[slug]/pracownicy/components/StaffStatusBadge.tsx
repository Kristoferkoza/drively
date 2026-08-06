import { Badge } from '@/components/ui/badge';

import { getStaffStatusLabel, getStaffStatusVariant } from '@/lib/status/staff';

import type { StaffMember } from '../lib/schemas';

export const StaffStatusBadge = ({
    status,
}: {
    status: StaffMember['status'];
}) => (
    <Badge variant={getStaffStatusVariant(status)}>
        {getStaffStatusLabel(status)}
    </Badge>
);
