import type { SearchParams } from 'nuqs/server';

import { Heading } from '@/components/Heading';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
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
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug } = await params;
    const parsedSearchParams =
        await loadSchoolServiceOrdersSearchParams(searchParams);
    const {
        szukaj,
        status,
        realizacja,
        typ,
        sposob,
        od,
        do: dateTo,
        sortowanie,
        limit,
        offset,
    } = parsedSearchParams;

    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['finances:view'],
        denyAs: 'tab:finances:orders',
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const ordersResponse = await getSchoolServiceOrders(slug, {
        search: szukaj,
        status,
        fulfillmentStatus: realizacja,
        serviceType: typ,
        fulfillmentType: sposob,
        dateFrom: od,
        dateTo,
        sortBy: sortowanie,
        limit,
        offset,
    });

    return (
        <div className="space-y-4">
            <div className="space-y-1">
                <Heading level={2}>Zamówienia usług</Heading>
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
                        schoolSlug={slug}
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
