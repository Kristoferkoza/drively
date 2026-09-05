import { SearchIcon } from 'lucide-react';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';

import { isModuleEnabled } from '@/lib/feature-flags';
import { searchRoutes } from '@/lib/routes';
import type { DrivingHourBalance } from '@/lib/school-services';

import { DrivingHourBalanceCard } from './DrivingHourBalanceCard';

const sortBalances = (balances: DrivingHourBalance[]) =>
    [...balances].sort((first, second) => {
        const activeDiff =
            Number(second.status === 'active') -
            Number(first.status === 'active');
        if (activeDiff !== 0) return activeDiff;

        return second.createdAt.getTime() - first.createdAt.getTime();
    });

export const DrivingHourBalanceList = ({
    balances,
}: {
    balances: DrivingHourBalance[];
}) => {
    const sortedBalances = sortBalances(balances);

    if (sortedBalances.length === 0) {
        return (
            <EmptyState
                title="Brak kupionych jazd doszkalających"
                description="Po zakupie pakietu godzin poza kursem zobaczysz tutaj dostępne, zaplanowane i wykorzystane jednostki jazdy."
                action={
                    isModuleEnabled('marketplace') ? (
                        <EmptyStateAction
                            href={searchRoutes.schools.format()}
                            icon={SearchIcon}
                        >
                            Znajdź szkołę
                        </EmptyStateAction>
                    ) : undefined
                }
            />
        );
    }

    return (
        <section className="space-y-3">
            <div>
                <h2 className="font-heading text-foreground text-lg font-bold tracking-tight">
                    Twoje salda godzin
                </h2>
                <p className="text-muted-foreground text-sm">
                    Monitoruj godziny kupione poza kursem oraz jednostki już
                    zarezerwowane przez szkołę.
                </p>
            </div>

            <div className="space-y-3">
                {sortedBalances.map((balance) => (
                    <DrivingHourBalanceCard
                        key={balance.uuid}
                        balance={balance}
                    />
                ))}
            </div>
        </section>
    );
};
