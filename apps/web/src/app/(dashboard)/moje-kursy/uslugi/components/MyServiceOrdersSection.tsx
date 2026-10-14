'use client';

import { useTransition } from 'react';

import { SearchIcon, SearchX, ShoppingBag } from 'lucide-react';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { ServiceOrderFilters } from '@/components/ServiceOrderFilters';
import { EntityListContent } from '@/components/entity';
import { Pagination } from '@/components/pagination';

import { isModuleEnabled } from '@/lib/feature-flags';
import { searchRoutes } from '@/lib/routes';

import type { MyServiceOrder } from '../../lib/service-orders';
import { MyServiceOrderCard } from './MyServiceOrderCard';

interface MyServiceOrdersSectionProps {
    orders: MyServiceOrder[];
    ordersTotalCount: number;
    hasActiveFilters: boolean;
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
    hasActiveFilters,
}: MyServiceOrdersSectionProps) => {
    const [pending, startTransition] = useTransition();
    const sortedOrders = sortOrders(orders);

    return (
        <div className="space-y-4" aria-busy={pending}>
            {/* Five controls over nothing bought yet only stand between the
                reader and the empty state. */}
            {(ordersTotalCount > 0 || hasActiveFilters) && (
                <ServiceOrderFilters
                    startTransition={startTransition}
                    searchId="my-service-order-search"
                    searchLabel="Szukaj usługi lub szkoły"
                    searchPlaceholder="Szukaj usługi, szkoły albo opisu..."
                />
            )}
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
                        // Filtered and never-bought are opposite situations, so
                        // they get opposite actions: a filter emptying the list is
                        // not a reason to send an owner off to find a school.
                        icon={hasActiveFilters ? SearchX : ShoppingBag}
                        title={
                            hasActiveFilters
                                ? 'Brak pasujących usług'
                                : 'Brak kupionych usług'
                        }
                        description={
                            hasActiveFilters
                                ? 'Żadna z Twoich usług nie pasuje do wybranych filtrów. Wyczyść je, żeby zobaczyć wszystkie zamówienia.'
                                : 'Po zakupie usługi poza kursem zobaczysz tutaj status płatności, realizację oraz instrukcje przekazane przez szkołę.'
                        }
                        action={
                            hasActiveFilters ||
                            !isModuleEnabled('marketplace') ? undefined : (
                                <EmptyStateAction
                                    href={searchRoutes.schools.format()}
                                    icon={SearchIcon}
                                >
                                    Znajdź szkołę
                                </EmptyStateAction>
                            )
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
