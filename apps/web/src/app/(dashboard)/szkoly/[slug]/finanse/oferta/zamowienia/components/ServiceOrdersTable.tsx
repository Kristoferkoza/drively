import { StaticTable } from '@/components/static-table';

import type { SchoolServiceOrder } from '../lib/schemas';
import { getServiceOrderColumns } from './columns';

interface ServiceOrdersTableProps {
    schoolSlug: string;
    orders: SchoolServiceOrder[];
    canManageFinances: boolean;
}

export const ServiceOrdersTable = ({
    schoolSlug,
    orders,
    canManageFinances,
}: ServiceOrdersTableProps) => (
    <StaticTable
        data={orders}
        columns={getServiceOrderColumns({ schoolSlug, canManageFinances })}
        getRowKey={(order) => order.uuid}
    />
);
