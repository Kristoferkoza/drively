import { StatusBadge } from '@/components/entity/StatusBadge';
import type { BadgeVariant } from '@/components/ui/badge';

import type { SchoolReviewStatus } from '../lib/schemas';

const getReviewStatusMeta = (
    status: SchoolReviewStatus,
): { label: string; variant: BadgeVariant } => {
    switch (status) {
        case 'PENDING':
            return { label: 'Oczekująca', variant: 'pending' };
        case 'HIDDEN':
            return { label: 'Ukryta', variant: 'warning' };
        case 'PUBLIC':
        default:
            return { label: 'Publiczna', variant: 'success' };
    }
};

interface ReviewVisibilityBadgeProps {
    status: SchoolReviewStatus;
}

export const ReviewVisibilityBadge = ({
    status,
}: ReviewVisibilityBadgeProps) => {
    const meta = getReviewStatusMeta(status);

    return <StatusBadge label={meta.label} variant={meta.variant} />;
};
