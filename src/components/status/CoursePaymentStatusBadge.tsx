import { StatusBadge } from '@/components/entity';

import type { PaymentStatus } from '@/lib/status/payments';
import {
    getCoursePaymentStatusLabel,
    getPaymentStatusVariant,
} from '@/lib/status/payments';

interface CoursePaymentStatusBadgeProps {
    status: PaymentStatus;
    showIcon?: boolean;
}

export const CoursePaymentStatusBadge = ({
    status,
    showIcon = false,
}: CoursePaymentStatusBadgeProps) => (
    <StatusBadge
        label={getCoursePaymentStatusLabel(status)}
        variant={getPaymentStatusVariant(status)}
        showIcon={showIcon}
    />
);
