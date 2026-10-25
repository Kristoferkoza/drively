import { MetricTile } from '@/components/metrics';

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
        <MetricTile
            variant="card"
            label="Obszary wymagające uwagi"
            value={attentionCount}
        />
        <MetricTile
            variant="card"
            label="Płatności czekające na potwierdzenie"
            value={summary.totals.pendingCheckoutCount}
        />
        <MetricTile
            variant="card"
            label="Wygenerowano"
            value={formatDateTime(summary.generatedAt)}
        />
    </div>
);
