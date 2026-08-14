import type { SearchParams } from 'nuqs/server';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { FinancesAreaShell } from '../components/FinancesAreaShell';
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
    const { szukaj, status, realizacja, typ, sposob, limit, offset } =
        parsedSearchParams;

    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['finances:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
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
        limit,
        offset,
    });

    return (
        <FinancesAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <div className="space-y-4">
                <div className="space-y-1">
                    <h2 className="font-heading text-xl font-bold tracking-tight">
                        Zamówienia usług
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Monitoruj opłacone usługi dodatkowe i zarządzaj ich
                        realizacją operacyjną.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Realizacja usług</CardTitle>
                        <CardDescription>
                            Status płatności jest niezależny od statusu
                            realizacji. Usługi automatyczne, takie jak saldo
                            godzin, mogą być oznaczone jako zrealizowane od razu
                            po płatności.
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
        </FinancesAreaShell>
    );
};

export default SchoolServiceOrdersPage;
