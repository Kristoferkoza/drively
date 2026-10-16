import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatDateTime } from '@/lib/formatters/date';
import {
    getPaymentComplaintStatusLabel,
    getPaymentComplaintStatusVariant,
    paymentComplaintTypeLabels,
} from '@/lib/payments/labels';
import type { PaymentComplaint } from '@/lib/payments/schemas';

import { PaymentComplaintAdminActions } from './PaymentComplaintAdminActions';
import { PaymentComplaintInfoGrid } from './PaymentComplaintInfoGrid';
import { PaymentComplaintRefundNotice } from './PaymentComplaintRefundNotice';
import { PaymentComplaintReopenButton } from './PaymentComplaintReopenButton';
import { PaymentComplaintResolutionNotice } from './PaymentComplaintResolutionNotice';
import { formatComplaintWaiting } from './complaint-admin-helpers';

interface PaymentComplaintAdminCardProps {
    complaint: PaymentComplaint;
}

export const PaymentComplaintAdminCard = ({
    complaint,
}: PaymentComplaintAdminCardProps) => (
    <Card>
        <CardHeader className="gap-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="space-y-1">
                    <CardTitle>{complaint.subject}</CardTitle>
                    <CardDescription>
                        {paymentComplaintTypeLabels[complaint.complaintType]} ·{' '}
                        {formatDateTime(complaint.createdAt)}
                        {complaint.waitingDays != null &&
                            ` · ${formatComplaintWaiting(complaint.waitingDays)}`}
                    </CardDescription>
                </div>
                <Badge
                    variant={getPaymentComplaintStatusVariant(complaint.status)}
                >
                    {getPaymentComplaintStatusLabel(complaint.status)}
                </Badge>
            </div>
        </CardHeader>
        <CardContent className="space-y-4">
            <PaymentComplaintInfoGrid complaint={complaint} />

            <p className="text-muted-foreground text-sm">{complaint.message}</p>

            {complaint.refund && (
                <PaymentComplaintRefundNotice refund={complaint.refund} />
            )}

            {(complaint.handledAt || complaint.resolutionNote) && (
                <PaymentComplaintResolutionNotice complaint={complaint} />
            )}

            {complaint.canBeDecided && (
                <PaymentComplaintAdminActions complaint={complaint} />
            )}
            {complaint.canBeReopened && (
                <PaymentComplaintReopenButton complaint={complaint} />
            )}
        </CardContent>
    </Card>
);
