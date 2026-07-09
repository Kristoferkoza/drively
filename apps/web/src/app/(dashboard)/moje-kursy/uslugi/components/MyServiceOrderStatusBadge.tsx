import { Badge } from '@/components/ui/badge';

import {
    getMyServiceOrderFulfillmentStatusLabel,
    getMyServiceOrderFulfillmentStatusVariant,
    getMyServiceOrderStatusLabel,
    getMyServiceOrderStatusVariant,
    type MyServiceOrderFulfillmentStatus,
    type MyServiceOrderStatus,
} from '../../lib/service-orders';

interface MyServiceOrderPaymentStatusBadgeProps {
    status: MyServiceOrderStatus;
}

interface MyServiceOrderFulfillmentStatusBadgeProps {
    status: MyServiceOrderFulfillmentStatus;
}

export const MyServiceOrderPaymentStatusBadge = ({
    status,
}: MyServiceOrderPaymentStatusBadgeProps) => (
    <Badge variant={getMyServiceOrderStatusVariant(status)}>
        {getMyServiceOrderStatusLabel(status)}
    </Badge>
);

export const MyServiceOrderFulfillmentStatusBadge = ({
    status,
}: MyServiceOrderFulfillmentStatusBadgeProps) => (
    <Badge variant={getMyServiceOrderFulfillmentStatusVariant(status)}>
        {getMyServiceOrderFulfillmentStatusLabel(status)}
    </Badge>
);
