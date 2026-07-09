import { Badge } from '@/components/ui/badge';

import {
    getSchoolServiceOrderFulfillmentStatusLabel,
    getSchoolServiceOrderFulfillmentStatusVariant,
    getSchoolServiceOrderStatusLabel,
    getSchoolServiceOrderStatusVariant,
} from '../lib/constants';
import type {
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceOrderStatus,
} from '../lib/schemas';

interface ServiceOrderPaymentStatusBadgeProps {
    status: SchoolServiceOrderStatus;
}

interface ServiceOrderFulfillmentStatusBadgeProps {
    status: SchoolServiceOrderFulfillmentStatus;
}

export const ServiceOrderPaymentStatusBadge = ({
    status,
}: ServiceOrderPaymentStatusBadgeProps) => (
    <Badge variant={getSchoolServiceOrderStatusVariant(status)}>
        {getSchoolServiceOrderStatusLabel(status)}
    </Badge>
);

export const ServiceOrderFulfillmentStatusBadge = ({
    status,
}: ServiceOrderFulfillmentStatusBadgeProps) => (
    <Badge variant={getSchoolServiceOrderFulfillmentStatusVariant(status)}>
        {getSchoolServiceOrderFulfillmentStatusLabel(status)}
    </Badge>
);
