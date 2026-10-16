import type { PaymentComplaint } from '@/lib/payments/schemas';
import { paymentRoutes } from '@/lib/routes';
import { firstSearchParam } from '@/utils/first-search-param';
import { formatDaysPl } from '@/utils/pluralize-pl';

export interface PaymentComplaintAdminStats {
    totalComplaints: number;
    openComplaints: number;
    refundComplaints: number;
}

// The backend's operations links filter the queue through this parameter too.
export const COMPLAINT_STATUS_PARAM = 'status';

// Backend keyword for every open complaint, the set the operations count covers.
const OPEN_COMPLAINTS_FILTER = 'OPEN';

export type ComplaintStatusFilter =
    PaymentComplaint['status'] | typeof OPEN_COMPLAINTS_FILTER;

export const complaintStatusFilters = [
    { label: 'Wszystkie', value: '' },
    { label: 'Otwarte', value: OPEN_COMPLAINTS_FILTER },
    { label: 'Nowe', value: 'NEW' },
    { label: 'W weryfikacji', value: 'IN_REVIEW' },
    { label: 'Rozwiązane', value: 'RESOLVED' },
    { label: 'Odrzucone', value: 'REJECTED' },
    { label: 'Anulowane', value: 'CANCELLED' },
] as const satisfies readonly {
    label: string;
    value: ComplaintStatusFilter | '';
}[];

export const resolveComplaintStatusFilter = (
    value: string | string[] | undefined,
): ComplaintStatusFilter | undefined => {
    const rawValue = firstSearchParam(value);
    if (
        rawValue === OPEN_COMPLAINTS_FILTER ||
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
    status: ComplaintStatusFilter | '',
) => {
    if (!status) return paymentRoutes.complaintAdmin.format();
    return `${paymentRoutes.complaintAdmin.format()}?${COMPLAINT_STATUS_PARAM}=${status}`;
};

export const getPaymentComplaintAdminStats = (
    complaints: PaymentComplaint[],
): PaymentComplaintAdminStats => ({
    totalComplaints: complaints.length,
    openComplaints: complaints.filter((complaint) => complaint.canBeDecided)
        .length,
    refundComplaints: complaints.filter(
        (complaint) => complaint.complaintType === 'REFUND_REQUEST',
    ).length,
});

export const formatComplaintWaiting = (waitingDays: number): string =>
    waitingDays === 0 ? 'czeka od dziś' : `czeka ${formatDaysPl(waitingDays)}`;
