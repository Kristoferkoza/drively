import { BadgePercent, KeyRound, ReceiptText, RefreshCcw } from 'lucide-react';

import { MetricTile, MetricTileGrid } from '@/components/metrics';

interface ProfilePaymentsSummaryProps {
    successfulPaymentCount: number;
    activeEntitlementCount: number;
    activeSubscriptionCount: number;
    redeemedPromotionCount: number;
}

export const ProfilePaymentsSummary = ({
    successfulPaymentCount,
    activeEntitlementCount,
    activeSubscriptionCount,
    redeemedPromotionCount,
}: ProfilePaymentsSummaryProps) => (
    <MetricTileGrid>
        <MetricTile
            icon={ReceiptText}
            label="Opłacone płatności"
            value={successfulPaymentCount}
        />
        <MetricTile
            icon={KeyRound}
            label="Aktywne dostępy"
            value={activeEntitlementCount}
        />
        <MetricTile
            icon={RefreshCcw}
            label="Aktywne subskrypcje"
            value={activeSubscriptionCount}
        />
        <MetricTile
            icon={BadgePercent}
            label="Zrealizowane kody"
            value={redeemedPromotionCount}
        />
    </MetricTileGrid>
);
