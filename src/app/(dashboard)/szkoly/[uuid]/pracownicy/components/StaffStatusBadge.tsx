import { Badge } from '@/components/ui/badge';

import type { StaffMember } from '../lib/schemas';

const getStatusLabel = (status: StaffMember['status']): string => {
    switch (status) {
        case 'ACTIVE':
            return 'Aktywny';
        case 'INACTIVE':
            return 'Nieaktywny';
    }
};

export const StaffStatusBadge = ({
    status,
}: {
    status: StaffMember['status'];
}) => (
    <Badge variant={status === 'ACTIVE' ? 'success' : 'secondary'}>
        {getStatusLabel(status)}
    </Badge>
);
