import { Badge } from '@/components/ui/badge';

import type {
    ServiceOrderFulfillmentStatus,
    ServiceOrderStatus,
} from '@/lib/school-services/service-orders';
import {
    getServiceOrderFulfillmentStatusLabel,
    getServiceOrderFulfillmentStatusVariant,
    getServiceOrderStatusLabel,
    getServiceOrderStatusVariant,
} from '@/lib/school-services/service-orders';

interface ServiceOrderPaymentStatusBadgeProps {
    status: ServiceOrderStatus;
}

interface ServiceOrderFulfillmentStatusBadgeProps {
    status: ServiceOrderFulfillmentStatus;
}

export const ServiceOrderPaymentStatusBadge = ({
    status,
}: ServiceOrderPaymentStatusBadgeProps) => (
    <Badge variant={getServiceOrderStatusVariant(status)}>
        {getServiceOrderStatusLabel(status)}
    </Badge>
);

export const ServiceOrderFulfillmentStatusBadge = ({
    status,
}: ServiceOrderFulfillmentStatusBadgeProps) => (
    <Badge variant={getServiceOrderFulfillmentStatusVariant(status)}>
        {getServiceOrderFulfillmentStatusLabel(status)}
    </Badge>
);
