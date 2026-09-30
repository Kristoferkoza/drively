import type { PaymentComplaint } from '@/lib/payments/schemas';
import { paymentRoutes } from '@/lib/routes';
import { firstSearchParam } from '@/utils/first-search-param';

export interface PaymentComplaintAdminStats {
    totalComplaints: number;
    openComplaints: number;
    refundComplaints: number;
}

// The backend's operations links filter the queue through this parameter too.
export const COMPLAINT_STATUS_PARAM = 'status';

export const complaintStatusFilters = [
    { label: 'Wszystkie', value: '' },
    { label: 'Nowe', value: 'NEW' },
    { label: 'W weryfikacji', value: 'IN_REVIEW' },
    { label: 'Rozwiązane', value: 'RESOLVED' },
    { label: 'Odrzucone', value: 'REJECTED' },
    { label: 'Anulowane', value: 'CANCELLED' },
] as const satisfies readonly {
    label: string;
    value: PaymentComplaint['status'] | '';
}[];

export const resolveComplaintStatusFilter = (
    value: string | string[] | undefined,
): PaymentComplaint['status'] | undefined => {
    const rawValue = firstSearchParam(value);
    if (
        rawValue === 'NEW' ||
        rawValue === 'IN_REVIEW' ||
        rawValue === 'RESOLVED' ||
        rawValue === 'REJECTED' ||
        rawValue === 'CANCELLED'
    ) {
        return rawValue;
    }
    return undefined;
};

export const buildComplaintStatusFilterHref = (
    status: PaymentComplaint['status'] | '',
) => {
    if (!status) return paymentRoutes.complaintAdmin.format();
    return `${paymentRoutes.complaintAdmin.format()}?${COMPLAINT_STATUS_PARAM}=${status}`;
};

export const getPaymentComplaintAdminStats = (
    complaints: PaymentComplaint[],
): PaymentComplaintAdminStats => ({
    totalComplaints: complaints.length,
    openComplaints: complaints.filter(
        (complaint) =>
            complaint.status === 'NEW' || complaint.status === 'IN_REVIEW',
    ).length,
    refundComplaints: complaints.filter(
        (complaint) => complaint.complaintType === 'REFUND_REQUEST',
    ).length,
});
