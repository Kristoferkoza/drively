import { StaticTable } from '@/components/static-table';

import type { SchoolServiceOrder } from '../lib/schemas';
import { getServiceOrderColumns } from './columns';

interface ServiceOrdersTableProps {
    schoolUuid: string;
    orders: SchoolServiceOrder[];
    canManageFinances: boolean;
}

export const ServiceOrdersTable = ({
    schoolUuid,
    orders,
    canManageFinances,
}: ServiceOrdersTableProps) => (
    <StaticTable
        data={orders}
        columns={getServiceOrderColumns({ schoolUuid, canManageFinances })}
        getRowKey={(order) => order.uuid}
    />
);
