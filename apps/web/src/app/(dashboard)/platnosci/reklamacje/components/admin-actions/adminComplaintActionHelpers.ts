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

    // Kwoty w tym obszarze sa w calych PLN (nie w groszach) - zgodnie z
    // backendem, gdzie requested_amount/checkout_session.amount to cale zlote.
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
