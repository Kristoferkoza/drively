import { BookOpen } from 'lucide-react';

import { MetricTileGrid } from '@/components/metrics';
import { Badge } from '@/components/ui/badge';

import { formatMoney } from '@/lib/formatters/money';
import { schoolRoutes } from '@/lib/routes';
import { pluralizePl } from '@/utils/pluralizePl';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { PricingStats } from '../../lib/dashboard-schemas';
import { PricingMetricTile } from './PricingMetricTile';

interface PricingCardProps {
    schoolUuid: string;
    stats: PricingStats;
}

const getLowestPriceLabel = (lowestPrice: number | null) => {
    if (lowestPrice === null) return '—';

    return formatMoney(lowestPrice);
};

const getOffersDescription = (activeOffersCount: number) =>
    `${activeOffersCount} ${pluralizePl(activeOffersCount, {
        one: 'aktywna oferta',
        few: 'aktywne oferty',
        many: 'aktywnych ofert',
    })}`;

export const PricingCard = ({ schoolUuid, stats }: PricingCardProps) => {
    const hasActiveOffers = stats.activeOffersCount > 0;

    return (
        <DashboardCardWrapper
            title="Cennik"
            href={schoolRoutes.pricing.format({ schoolUuid })}
            icon={BookOpen}
            iconColor="purple"
            description={getOffersDescription(stats.activeOffersCount)}
        >
            <div className="space-y-4 py-2">
                <MetricTileGrid className="grid-cols-2 gap-2 lg:grid-cols-4 xl:grid-cols-4">
                    <PricingMetricTile
                        value={stats.activeOffersCount}
                        label="aktywne oferty"
                    />
                    <PricingMetricTile
                        value={stats.activeCategoriesCount}
                        label="kategorie"
                    />
                    <PricingMetricTile
                        value={getLowestPriceLabel(stats.lowestPrice)}
                        label="najniższa cena"
                    />
                    <PricingMetricTile
                        value={stats.acceptingEnrollmentsCount}
                        label="przyjmują zapisy"
                    />
                </MetricTileGrid>

                <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={hasActiveOffers ? 'success' : 'secondary'}>
                        {stats.totalOffersCount}{' '}
                        {pluralizePl(stats.totalOffersCount, {
                            one: 'oferta w cenniku',
                            few: 'oferty w cenniku',
                            many: 'ofert w cenniku',
                        })}
                    </Badge>

                    {!hasActiveOffers && (
                        <p className="text-muted-foreground text-sm">
                            Dodaj aktywną ofertę, żeby kursanci widzieli cennik
                            w publicznej wyszukiwarce.
                        </p>
                    )}
                </div>
            </div>
        </DashboardCardWrapper>
    );
};
