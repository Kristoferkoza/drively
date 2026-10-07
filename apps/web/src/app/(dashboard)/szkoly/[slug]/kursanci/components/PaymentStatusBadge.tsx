import { Badge } from '@/components/ui/badge';

import {
    getCourseSettlementLabel,
    getCourseSettlementVariant,
    type CourseSettlementState,
} from '@/lib/status/payments';

interface PaymentStatusBadgeProps {
    status: CourseSettlementState;
}

// The subject is the payment, never the course: the badge sits under a
// "Płatność" header, so it takes the feminine wording.
export const PaymentStatusBadge = ({ status }: PaymentStatusBadgeProps) => (
    <Badge variant={getCourseSettlementVariant(status)}>
        {getCourseSettlementLabel(status)}
    </Badge>
);
