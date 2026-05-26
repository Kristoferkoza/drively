import { StatusBadge } from '@/components/entity';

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
    <StatusBadge
        label={getStatusLabel(status)}
        variant={status === 'ACTIVE' ? 'success' : 'secondary'}
    />
);
