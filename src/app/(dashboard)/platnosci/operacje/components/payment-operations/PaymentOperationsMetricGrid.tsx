import { Card, CardContent } from '@/components/ui/card';

import { formatDateTime } from '@/lib/formatters/date';
import type { PaymentOperationsSummary } from '@/lib/payments/schemas';

interface PaymentOperationsMetricGridProps {
    attentionCount: number;
    summary: PaymentOperationsSummary;
}

export const PaymentOperationsMetricGrid = ({
    attentionCount,
    summary,
}: PaymentOperationsMetricGridProps) => (
    <div className="grid gap-3 md:grid-cols-3">
        <Card>
            <CardContent className="p-4">
                <p className="text-muted-foreground text-sm">
                    Obszary wymagające uwagi
                </p>
                <p className="text-2xl font-bold">{attentionCount}</p>
            </CardContent>
        </Card>
        <Card>
            <CardContent className="p-4">
                <p className="text-muted-foreground text-sm">
                    Checkouty oczekujące
                </p>
                <p className="text-2xl font-bold">
                    {summary.totals.pendingCheckoutCount}
                </p>
            </CardContent>
        </Card>
        <Card>
            <CardContent className="p-4">
                <p className="text-muted-foreground text-sm">Wygenerowano</p>
                <p className="text-lg font-bold">
                    {formatDateTime(summary.generatedAt)}
                </p>
            </CardContent>
        </Card>
    </div>
);
