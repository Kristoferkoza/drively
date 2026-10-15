import type { TransitionStartFunction } from 'react';

import { StaticTable } from '@/components/static-table';

import type { SchoolServiceOrder } from '../lib/schemas';
import { SERVICE_ORDER_DEFAULT_SORT, getServiceOrderColumns } from './columns';

interface ServiceOrdersTableProps {
    schoolSlug: string;
    orders: SchoolServiceOrder[];
    canManageFinances: boolean;
    startTransition: TransitionStartFunction;
}

export const ServiceOrdersTable = ({
    schoolSlug,
    orders,
    canManageFinances,
    startTransition,
}: ServiceOrdersTableProps) => (
    <StaticTable
        data={orders}
        columns={getServiceOrderColumns({ schoolSlug, canManageFinances })}
        getRowKey={(order) => order.uuid}
        sort={{ defaultValue: SERVICE_ORDER_DEFAULT_SORT, startTransition }}
    />
);
