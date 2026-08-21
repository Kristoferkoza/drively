import { Badge } from '@/components/ui/badge';

import type { PaymentStatus } from '@/lib/status/payments';
import {
    getCoursePaymentStatusLabel,
    getPaymentStatusVariant,
} from '@/lib/status/payments';

interface CoursePaymentStatusBadgeProps {
    status: PaymentStatus;
}

export const CoursePaymentStatusBadge = ({
    status,
}: CoursePaymentStatusBadgeProps) => (
    <Badge variant={getPaymentStatusVariant(status)}>
        {getCoursePaymentStatusLabel(status)}
    </Badge>
);
