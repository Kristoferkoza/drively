'use client';

import { useTransition } from 'react';

import { ServiceOrderFilters } from '@/components/ServiceOrderFilters';
import { EntityListContent } from '@/components/entity';
import { Pagination } from '@/components/pagination';

import type { SchoolServiceOrder } from '../lib/schemas';
import { ServiceOrdersTable } from './ServiceOrdersTable';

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
                startTransition={startTransition}
                searchId="service-order-search"
                searchLabel="Szukaj klienta lub usługi"
                searchPlaceholder="Szukaj klienta, maila albo usługi..."
            />
            <EntityListContent pending={pending}>
                <ServiceOrdersTable
                    schoolSlug={schoolSlug}
                    orders={orders}
                    canManageFinances={canManageFinances}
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
