import { Badge } from '@/components/ui/badge';

import type { StaffMember } from '../lib/schemas';

const statusLabels: Record<StaffMember['status'], string> = {
    ACTIVE: 'Aktywny',
    INACTIVE: 'Nieaktywny',
};

export const StaffStatusBadge = ({
    status,
}: {
    status: StaffMember['status'];
}) => (
    <Badge variant={status === 'ACTIVE' ? 'success' : 'secondary'}>
        {statusLabels[status]}
    </Badge>
);
