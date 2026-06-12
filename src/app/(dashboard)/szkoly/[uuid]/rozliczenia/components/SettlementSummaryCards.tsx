import { Banknote, Clock3, Landmark, ReceiptText } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

import { formatMoney } from '@/lib/formatters/money';

import type { FinanceSettlement } from '../../finanse/lib/schemas';

interface SettlementSummaryCardsProps {
    settlement: FinanceSettlement;
}

const SummaryCard = ({
    label,
    value,
    helper,
    icon: Icon,
}: {
    label: string;
    value: string;
    helper: string;
    icon: React.ComponentType<{ className?: string }>;
}) => (
    <Card>
        <CardContent className="flex items-start gap-4 p-4">
            <span className="bg-primary/10 text-primary rounded-lg p-3">
                <Icon className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
                <p className="text-muted-foreground text-sm">{label}</p>
                <p className="text-2xl font-bold tabular-nums">{value}</p>
                <p className="text-muted-foreground text-xs">{helper}</p>
            </div>
        </CardContent>
    </Card>
);

export const SettlementSummaryCards = ({
    settlement,
}: SettlementSummaryCardsProps) => (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <SummaryCard
            label="Oczekujące"
            value={formatMoney(settlement.providerPendingAmount, {
                currency: settlement.currency,
            })}
            helper="Środki szkoły oczekujące na najbliższą wypłatę."
            icon={Clock3}
        />
        <SummaryCard
            label="Zaplanowane wypłaty"
            value={formatMoney(settlement.providerScheduledAmount, {
                currency: settlement.currency,
            })}
            helper="Kwota ujęta w zaplanowanych rozliczeniach."
            icon={Landmark}
        />
        <SummaryCard
            label="Wypłacone"
            value={formatMoney(settlement.providerPaidAmount, {
                currency: settlement.currency,
            })}
            helper="Suma rozliczeń oznaczonych jako wypłacone."
            icon={Banknote}
        />
        <SummaryCard
            label="Koszt obsługi płatności"
            value={formatMoney(settlement.providerFeeAmount, {
                currency: settlement.currency,
            })}
            helper="Koszt obsługi płatności oddzielony od prowizji Drively."
            icon={ReceiptText}
        />
        <SummaryCard
            label="Prowizja Drively"
            value={formatMoney(settlement.platformFeeAmount, {
                currency: settlement.currency,
            })}
            helper="Suma prowizji z zakończonych płatności."
            icon={ReceiptText}
        />
    </div>
);
