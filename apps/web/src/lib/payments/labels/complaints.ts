import type { BadgeVariant } from '@/components/ui/badge';

import type { StatusPresentation } from '@/lib/status/presentation';
import { safeGet } from '@/utils/safe-get';

import type { PaymentComplaint } from '../schemas';

type PaymentComplaintStatus = PaymentComplaint['status'];

// The type names what the complaint is about, not how it is going, so it has no
// tone and stays a label map.
export const paymentComplaintTypeLabels = {
    REFUND_REQUEST: 'Prośba o zwrot',
    ACCESS_PROBLEM: 'Problem z dostępem',
    INVOICE_REQUEST: 'Dokument sprzedaży',
    OTHER: 'Inna sprawa',
} as const satisfies Record<PaymentComplaint['complaintType'], string>;

const PAYMENT_COMPLAINT_STATUS: Record<
    PaymentComplaintStatus,
    StatusPresentation
> = {
    NEW: { label: 'Nowa', variant: 'pending' },
    IN_REVIEW: { label: 'W weryfikacji', variant: 'pending' },
    RESOLVED: { label: 'Rozwiązana', variant: 'success' },
    REJECTED: { label: 'Odrzucona', variant: 'destructive' },
    CANCELLED: { label: 'Anulowana', variant: 'secondary' },
};

export const getPaymentComplaintStatusLabel = (
    status: PaymentComplaintStatus,
): string => safeGet(PAYMENT_COMPLAINT_STATUS, status)?.label ?? status;

export const getPaymentComplaintStatusVariant = (
    status: PaymentComplaintStatus,
): BadgeVariant =>
    safeGet(PAYMENT_COMPLAINT_STATUS, status)?.variant ?? 'secondary';
