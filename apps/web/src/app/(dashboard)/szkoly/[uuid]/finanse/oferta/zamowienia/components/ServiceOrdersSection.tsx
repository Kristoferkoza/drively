'use client';

import { useTransition } from 'react';

import { EntityListContent } from '@/components/entity';
import { Pagination } from '@/components/pagination';

import type { SchoolServiceOrder } from '../lib/schemas';
import { ServiceOrderFilters } from './ServiceOrderFilters';
import { ServiceOrdersTable } from './ServiceOrdersTable';

interface ServiceOrdersSectionProps {
    schoolUuid: string;
    orders: SchoolServiceOrder[];
    ordersTotalCount: number;
    canManageFinances: boolean;
}

export const ServiceOrdersSection = ({
    schoolUuid,
    orders,
    ordersTotalCount,
    canManageFinances,
}: ServiceOrdersSectionProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <div className="space-y-4" aria-busy={pending}>
            <ServiceOrderFilters startTransition={startTransition} />
            <EntityListContent pending={pending}>
                <ServiceOrdersTable
                    schoolUuid={schoolUuid}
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
