import { ClipboardList } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { ServiceOrdersSection } from './components/ServiceOrdersSection';
import { getSchoolServiceOrders } from './lib/api';
import { loadSchoolServiceOrdersSearchParams } from './lib/searchParams';

export default async function SchoolServiceOrdersPage({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) {
    const { uuid } = await params;
    const parsedSearchParams =
        await loadSchoolServiceOrdersSearchParams(searchParams);
    const { szukaj, status, realizacja, typ, sposob, limit, offset } =
        parsedSearchParams;

    const access = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['financeView'],
    });
    const ordersResponse = await getSchoolServiceOrders(uuid, {
        search: szukaj,
        status,
        fulfillmentStatus: realizacja,
        serviceType: typ,
        fulfillmentType: sposob,
        limit,
        offset,
    });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Zamówienia usług"
                description="Monitoruj opłacone usługi dodatkowe i zarządzaj ich realizacją operacyjną."
                icon={ClipboardList}
                iconColor="purple"
                backLinkHref={schoolRoutes.finances.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do finansów"
            />

            <Card>
                <CardHeader>
                    <CardTitle>Realizacja usług</CardTitle>
                    <CardDescription>
                        Status płatności jest niezależny od statusu realizacji.
                        Usługi automatyczne, takie jak saldo godzin, mogą być
                        oznaczone jako zrealizowane od razu po płatności.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <ServiceOrdersSection
                        schoolUuid={uuid}
                        orders={ordersResponse.orders}
                        ordersTotalCount={ordersResponse.ordersTotalCount}
                        canManageFinances={access.canManageFinances}
                    />
                </CardContent>
            </Card>
        </div>
    );
}
