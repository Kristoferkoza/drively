import type { ComponentType } from 'react';

import { BadgePercent, KeyRound, ReceiptText, RefreshCcw } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

interface ProfilePaymentsSummaryProps {
    successfulPaymentCount: number;
    activeEntitlementCount: number;
    activeSubscriptionCount: number;
    redeemedPromotionCount: number;
}

const SummaryTile = ({
    label,
    value,
    icon: Icon,
}: {
    label: string;
    value: string | number;
    icon: ComponentType<{ className?: string }>;
}) => (
    <Card>
        <CardContent className="flex items-center gap-4 p-4">
            <span className="bg-primary/10 text-primary-text rounded-lg p-3">
                <Icon className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
                <p className="text-muted-foreground text-sm">{label}</p>
                <p className="text-xl font-bold">{value}</p>
            </div>
        </CardContent>
    </Card>
);

export const ProfilePaymentsSummary = ({
    successfulPaymentCount,
    activeEntitlementCount,
    activeSubscriptionCount,
    redeemedPromotionCount,
}: ProfilePaymentsSummaryProps) => (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryTile
            icon={ReceiptText}
            label="Opłacone płatności"
            value={successfulPaymentCount}
        />
        <SummaryTile
            icon={KeyRound}
            label="Aktywne dostępy"
            value={activeEntitlementCount}
        />
        <SummaryTile
            icon={RefreshCcw}
            label="Aktywne subskrypcje"
            value={activeSubscriptionCount}
        />
        <SummaryTile
            icon={BadgePercent}
            label="Zrealizowane kody"
            value={redeemedPromotionCount}
        />
    </div>
);
