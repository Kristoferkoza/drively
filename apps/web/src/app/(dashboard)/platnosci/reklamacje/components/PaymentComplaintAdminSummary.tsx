import { MetricTile } from '@/components/metrics';

import type { PaymentComplaintAdminStats } from './complaint-admin-helpers';

interface PaymentComplaintAdminSummaryProps {
    stats: PaymentComplaintAdminStats;
}

export const PaymentComplaintAdminSummary = ({
    stats,
}: PaymentComplaintAdminSummaryProps) => (
    <div className="grid gap-3 md:grid-cols-3">
        <MetricTile
            variant="card"
            label="Zgłoszenia w widoku"
            value={stats.totalComplaints}
        />
        <MetricTile
            variant="card"
            label="Otwarte sprawy"
            value={stats.openComplaints}
        />
        <MetricTile
            variant="card"
            label="Prośby o zwrot"
            value={stats.refundComplaints}
        />
    </div>
);
