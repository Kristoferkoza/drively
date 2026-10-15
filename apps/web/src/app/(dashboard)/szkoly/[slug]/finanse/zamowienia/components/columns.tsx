import { createColumn } from '@/components/static-table';
import { Badge } from '@/components/ui/badge';

import { formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import {
    getSchoolServiceFulfillmentLabel,
    getSchoolServiceTypeLabel,
} from '@/lib/school-services';

import type { SchoolServiceOrder } from '../lib/schemas';
import { ServiceOrderFulfillmentDialog } from './ServiceOrderFulfillmentDialog';
import {
    ServiceOrderFulfillmentStatusBadge,
    ServiceOrderPaymentStatusBadge,
} from './ServiceOrderStatusBadge';

// The backend's order when the address names none: the newest purchase first.
export const SERVICE_ORDER_DEFAULT_SORT = 'purchased-desc';

interface ServiceOrderColumnsParams {
    schoolSlug: string;
    canManageFinances: boolean;
}

export const getServiceOrderColumns = ({
    schoolSlug,
    canManageFinances,
}: ServiceOrderColumnsParams) => [
    createColumn<SchoolServiceOrder>({
        header: 'Klient',
        cell: (order) => (
            <div className="space-y-1">
                <div className="font-bold">{order.customerName}</div>
                <div className="text-muted-foreground text-xs">
                    {order.customerEmail}
                </div>
            </div>
        ),
    }),
    createColumn<SchoolServiceOrder>({
        header: 'Usługa',
        cell: (order) => (
            <div className="space-y-1">
                <div className="font-bold">{order.serviceName}</div>
                <div className="text-muted-foreground text-xs">
                    {getSchoolServiceTypeLabel(order.serviceType)} ·{' '}
                    {getSchoolServiceFulfillmentLabel(order.fulfillmentType)}
                </div>
                {order.drivingHourBalanceUuid && (
                    <Badge variant="default">Saldo godzin</Badge>
                )}
            </div>
        ),
    }),
    createColumn<SchoolServiceOrder>({
        header: 'Statusy',
        cell: (order) => (
            <div className="flex flex-wrap gap-1">
                <ServiceOrderPaymentStatusBadge status={order.status} />
                <ServiceOrderFulfillmentStatusBadge
                    status={order.fulfillmentStatus}
                />
            </div>
        ),
    }),
    createColumn<SchoolServiceOrder>({
        header: 'Ilość i kwota',
        sortKey: 'amount',
        headerClassName: 'text-right',
        cellClassName: 'text-right',
        cell: (order) => (
            <div className="space-y-1 text-sm">
                <div>
                    <span className="font-bold">{order.quantity}</span>{' '}
                    {order.unitLabel} × {formatMoney(order.unitPrice)}
                </div>
                <div className="font-bold tabular-nums">
                    {formatMoney(order.totalAmount)}
                </div>
            </div>
        ),
    }),
    createColumn<SchoolServiceOrder>({
        header: 'Daty',
        sortKey: 'purchased',
        cell: (order) => (
            <div className="space-y-1 text-sm">
                <div>
                    <span className="text-muted-foreground">Zakup:</span>{' '}
                    {formatDateTime(order.paidAt ?? order.createdAt)}
                </div>
                <div>
                    <span className="text-muted-foreground">Realizacja:</span>{' '}
                    {formatDateTime(order.fulfilledAt)}
                </div>
            </div>
        ),
    }),
    createColumn<SchoolServiceOrder>({
        header: 'Notatka',
        cell: (order) =>
            order.fulfillmentNote ? (
                <span className="text-sm">{order.fulfillmentNote}</span>
            ) : (
                <span className="text-muted-foreground text-sm">-</span>
            ),
    }),
    ...(canManageFinances
        ? [
              createColumn<SchoolServiceOrder>({
                  header: 'Akcje',
                  cell: (order) => (
                      <ServiceOrderFulfillmentDialog
                          schoolSlug={schoolSlug}
                          order={order}
                      />
                  ),
                  width: 'fit',
              }),
          ]
        : []),
];
