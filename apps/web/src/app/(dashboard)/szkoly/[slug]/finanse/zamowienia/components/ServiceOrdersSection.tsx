'use client';

import { useTransition } from 'react';

import { ServiceOrderFilters } from '@/components/ServiceOrderFilters';
import { EntityListContent } from '@/components/entity';
import { Pagination } from '@/components/pagination';
import {
    StaticTableSortSelect,
    getSortOptions,
} from '@/components/static-table';

import type { SchoolServiceOrder } from '../lib/schemas';
import { ServiceOrdersTable } from './ServiceOrdersTable';
import { SERVICE_ORDER_DEFAULT_SORT, getServiceOrderColumns } from './columns';

interface ServiceOrdersSectionProps {
    schoolSlug: string;
    orders: SchoolServiceOrder[];
    ordersTotalCount: number;
    canManageFinances: boolean;
}

export const ServiceOrdersSection = ({
    schoolSlug,
    orders,
    ordersTotalCount,
    canManageFinances,
}: ServiceOrdersSectionProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <div className="space-y-4" aria-busy={pending}>
            <ServiceOrderFilters
                card={false}
                startTransition={startTransition}
                searchId="service-order-search"
                searchLabel="Szukaj klienta lub usługi"
                searchPlaceholder="Szukaj klienta, maila albo usługi..."
                withPeriod
                sortSelect={
                    <StaticTableSortSelect
                        options={getSortOptions(
                            getServiceOrderColumns({
                                schoolSlug,
                                canManageFinances,
                            }),
                        )}
                        sort={{
                            defaultValue: SERVICE_ORDER_DEFAULT_SORT,
                            startTransition,
                        }}
                        className="md:hidden"
                    />
                }
            />
            <EntityListContent pending={pending}>
                <ServiceOrdersTable
                    schoolSlug={schoolSlug}
                    orders={orders}
                    canManageFinances={canManageFinances}
                    startTransition={startTransition}
                />
                <Pagination
                    totalItems={ordersTotalCount}
                    pending={pending}
                    startTransition={startTransition}
                />
            </EntityListContent>
        </div>
    );
};
