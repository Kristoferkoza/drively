'use client';

import { useTransition } from 'react';

import { SearchIcon } from 'lucide-react';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { ServiceOrderFilters } from '@/components/ServiceOrderFilters';
import { EntityListContent } from '@/components/entity';
import { Pagination } from '@/components/pagination';

import { searchRoutes } from '@/lib/routes';

import type { MyServiceOrder } from '../../lib/service-orders';
import { MyServiceOrderCard } from './MyServiceOrderCard';

interface MyServiceOrdersSectionProps {
    orders: MyServiceOrder[];
    ordersTotalCount: number;
}

const sortOrders = (orders: MyServiceOrder[]) =>
    [...orders].sort((first, second) => {
        const activeDiff =
            Number(second.status === 'PAID') - Number(first.status === 'PAID');
        if (activeDiff !== 0) return activeDiff;

        return second.createdAt.getTime() - first.createdAt.getTime();
    });

export const MyServiceOrdersSection = ({
    orders,
    ordersTotalCount,
}: MyServiceOrdersSectionProps) => {
    const [pending, startTransition] = useTransition();
    const sortedOrders = sortOrders(orders);

    return (
        <div className="space-y-4" aria-busy={pending}>
            <ServiceOrderFilters
                startTransition={startTransition}
                searchId="my-service-order-search"
                searchLabel="Szukaj usługi lub szkoły"
                searchPlaceholder="Szukaj usługi, szkoły albo opisu..."
            />
            <EntityListContent pending={pending}>
                {sortedOrders.length > 0 ? (
                    <div className="space-y-3">
                        {sortedOrders.map((order) => (
                            <MyServiceOrderCard
                                key={order.uuid}
                                order={order}
                            />
                        ))}
                    </div>
                ) : (
                    <EmptyState
                        title="Brak kupionych usług"
                        description="Po zakupie usługi poza kursem zobaczysz tutaj status płatności, realizację oraz instrukcje przekazane przez szkołę."
                        action={
                            <EmptyStateAction
                                href={searchRoutes.schools.format()}
                                icon={SearchIcon}
                            >
                                Znajdź szkołę
                            </EmptyStateAction>
                        }
                    />
                )}
                <Pagination
                    totalItems={ordersTotalCount}
                    pending={pending}
                    startTransition={startTransition}
                />
            </EntityListContent>
        </div>
    );
};
