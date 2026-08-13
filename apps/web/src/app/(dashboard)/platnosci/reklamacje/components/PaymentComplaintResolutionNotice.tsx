import { formatDateTime } from '@/lib/formatters/date';
import type { PaymentComplaint } from '@/lib/payments/schemas';

interface PaymentComplaintResolutionNoticeProps {
    complaint: PaymentComplaint;
}

export const PaymentComplaintResolutionNotice = ({
    complaint,
}: PaymentComplaintResolutionNoticeProps) => (
    <div className="rounded-none border p-3 text-sm">
        <p className="font-bold">Ostatnia decyzja zespołu obsługi</p>
        {complaint.handledAt && (
            <p className="text-muted-foreground">
                {formatDateTime(complaint.handledAt)}
                {complaint.handledByEmail
                    ? ` · ${complaint.handledByEmail}`
                    : ''}
            </p>
        )}
        {complaint.resolutionNote && (
            <p className="text-muted-foreground mt-1">
                {complaint.resolutionNote}
            </p>
        )}
    </div>
);
