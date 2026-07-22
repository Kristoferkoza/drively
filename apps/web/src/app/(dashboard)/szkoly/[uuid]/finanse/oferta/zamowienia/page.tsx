import type { SearchParams } from 'nuqs/server';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../../lib/access';
import { ServiceOrdersSection } from './components/ServiceOrdersSection';
import { getSchoolServiceOrders } from './lib/api';
import { loadSchoolServiceOrdersSearchParams } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Zamówienia usług',
    'Przeglądaj zamówienia usług i obsługuj dodatkowe potrzeby kursantów.',
);
const SchoolServiceOrdersPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { uuid } = await params;
    const parsedSearchParams =
        await loadSchoolServiceOrdersSearchParams(searchParams);
    const { szukaj, status, realizacja, typ, sposob, limit, offset } =
        parsedSearchParams;

    const access = await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: ['finances:view'],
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
        <div className="space-y-4">
            <div className="space-y-1">
                <h3 className="text-xl font-bold">Zamówienia usług</h3>
                <p className="text-muted-foreground text-sm">
                    Monitoruj opłacone usługi dodatkowe i zarządzaj ich
                    realizacją operacyjną.
                </p>
            </div>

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
};

export default SchoolServiceOrdersPage;
