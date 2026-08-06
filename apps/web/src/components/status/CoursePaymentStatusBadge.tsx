import { Badge } from '@/components/ui/badge';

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
    <Badge variant={getPaymentStatusVariant(status)} showIcon={showIcon}>
        {getCoursePaymentStatusLabel(status)}
    </Badge>
);
