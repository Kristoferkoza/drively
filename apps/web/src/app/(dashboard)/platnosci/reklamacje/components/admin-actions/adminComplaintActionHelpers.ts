import type { PaymentComplaint } from '@/lib/payments/schemas';

export const canCreatePaymentComplaintRefund = (complaint: PaymentComplaint) =>
    complaint.complaintType === 'REFUND_REQUEST' &&
    complaint.refund == null &&
    complaint.refundableAmount > 0;

export const parseRefundAmount = (value: string) => {
    const normalizedAmount = value.trim().replace(',', '.');

    if (!normalizedAmount) {
        return null;
    }

    // Amounts in this area are in whole PLN (not grosze) - consistent with the
    // backend, where requested_amount/checkout_session.amount are whole zloty.
    return Math.round(Number(normalizedAmount));
};

export const isInvalidRefundAmount = (
    amount: number | null,
    refundableAmount: number,
) =>
    amount == null ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > refundableAmount;
