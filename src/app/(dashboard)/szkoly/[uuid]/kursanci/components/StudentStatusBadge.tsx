import { StatusBadge } from '@/components/entity';
import type { BadgeVariant } from '@/components/ui/badge';

import type { SchoolStudent } from '../lib/schemas';

interface StudentStatusBadgeProps {
    status: SchoolStudent['status'];
}

const getStatusLabel = (status: SchoolStudent['status']): string => {
    switch (status) {
        case 'ACTIVE':
            return 'Aktywny';
        case 'SUSPENDED':
            return 'Wstrzymany';
        case 'INACTIVE':
            return 'Zakończony';
    }
};

const getStatusVariant = (status: SchoolStudent['status']): BadgeVariant => {
    switch (status) {
        case 'ACTIVE':
            return 'success';
        case 'SUSPENDED':
            return 'warning';
        case 'INACTIVE':
            return 'default';
    }
};

export const StudentStatusBadge = ({ status }: StudentStatusBadgeProps) => (
    <StatusBadge label={getStatusLabel(status)} variant={getStatusVariant(status)} />
);
