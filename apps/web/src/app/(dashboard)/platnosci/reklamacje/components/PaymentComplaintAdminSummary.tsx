import { Card, CardContent } from '@/components/ui/card';

import type { PaymentComplaintAdminStats } from './complaintAdminHelpers';

interface PaymentComplaintAdminSummaryProps {
    stats: PaymentComplaintAdminStats;
}

export const PaymentComplaintAdminSummary = ({
    stats,
}: PaymentComplaintAdminSummaryProps) => (
    <div className="grid gap-3 md:grid-cols-3">
        <Card>
            <CardContent className="p-4">
                <p className="text-muted-foreground text-sm">
                    Zgłoszenia w widoku
                </p>
                <p className="text-2xl font-bold">{stats.totalComplaints}</p>
            </CardContent>
        </Card>
        <Card>
            <CardContent className="p-4">
                <p className="text-muted-foreground text-sm">Otwarte sprawy</p>
                <p className="text-2xl font-bold">{stats.openComplaints}</p>
            </CardContent>
        </Card>
        <Card>
            <CardContent className="p-4">
                <p className="text-muted-foreground text-sm">Prośby o zwrot</p>
                <p className="text-2xl font-bold">{stats.refundComplaints}</p>
            </CardContent>
        </Card>
    </div>
);
