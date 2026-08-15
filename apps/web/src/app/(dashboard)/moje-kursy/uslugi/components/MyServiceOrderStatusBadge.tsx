import { Badge } from '@/components/ui/badge';

import {
    getServiceOrderFulfillmentStatusLabel,
    getServiceOrderFulfillmentStatusVariant,
    getServiceOrderStatusLabel,
    getServiceOrderStatusVariant,
    type ServiceOrderFulfillmentStatus,
    type ServiceOrderStatus,
} from '@/lib/school-services/service-orders';

interface MyServiceOrderPaymentStatusBadgeProps {
    status: ServiceOrderStatus;
}

interface MyServiceOrderFulfillmentStatusBadgeProps {
    status: ServiceOrderFulfillmentStatus;
}

export const MyServiceOrderPaymentStatusBadge = ({
    status,
}: MyServiceOrderPaymentStatusBadgeProps) => (
    <Badge variant={getServiceOrderStatusVariant(status)}>
        {getServiceOrderStatusLabel(status)}
    </Badge>
);

export const MyServiceOrderFulfillmentStatusBadge = ({
    status,
}: MyServiceOrderFulfillmentStatusBadgeProps) => (
    <Badge variant={getServiceOrderFulfillmentStatusVariant(status)}>
        {getServiceOrderFulfillmentStatusLabel(status)}
    </Badge>
);
