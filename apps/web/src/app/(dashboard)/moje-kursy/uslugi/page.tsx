import type { Metadata } from 'next';
import Link from 'next/link';

import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { myCourseRoutes } from '@/lib/routes';

import { getMyServiceOrders } from '../lib/api/courses';
import { MyServiceOrdersSection } from './components/MyServiceOrdersSection';
import { loadMyServiceOrdersSearchParams } from './lib/searchParams';

export const metadata: Metadata = {
    title: 'Moje usługi',
    description: 'Zobacz usługi dodatkowe kupione w szkołach jazdy.',
};

const MyServiceOrdersPage = async ({
    searchParams,
}: {
    searchParams: Promise<SearchParams>;
}) => {
    const parsedSearchParams =
        await loadMyServiceOrdersSearchParams(searchParams);
    const { szukaj, status, realizacja, typ, sposob, limit, offset } =
        parsedSearchParams;

    const ordersResponse = await getMyServiceOrders({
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
                title="Moje usługi"
                description="Sprawdzaj status usług dodatkowych kupionych poza pełnym kursem."
                backLinkHref={myCourseRoutes.list.format()}
                backLinkText="Wróć do kursów"
            >
                <Button variant="outline" asChild>
                    <Link href={myCourseRoutes.drivingHourBalances.format()}>
                        Jazdy doszkalające
                    </Link>
                </Button>
            </DashboardHeader>

            <MyServiceOrdersSection
                orders={ordersResponse.orders}
                ordersTotalCount={ordersResponse.ordersTotalCount}
                hasActiveFilters={Boolean(
                    szukaj || status || realizacja || typ || sposob,
                )}
            />
        </div>
    );
};

export default MyServiceOrdersPage;
