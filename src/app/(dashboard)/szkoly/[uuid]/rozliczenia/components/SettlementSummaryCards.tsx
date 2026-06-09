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
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
            label="Dostępne do wypłaty"
            value={formatMoney(settlement.pendingPayoutAmount, {
                currency: settlement.currency,
            })}
            helper="Kwota możliwa do objęcia nowym wnioskiem."
            icon={Clock3}
        />
        <SummaryCard
            label="Wnioski w toku"
            value={formatMoney(settlement.scheduledPayoutAmount, {
                currency: settlement.currency,
            })}
            helper="Środki zarezerwowane w oczekujących wypłatach."
            icon={Landmark}
        />
        <SummaryCard
            label="Wypłacono"
            value={formatMoney(settlement.paidPayoutAmount, {
                currency: settlement.currency,
            })}
            helper="Suma wypłat oznaczonych jako opłacone."
            icon={Banknote}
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
