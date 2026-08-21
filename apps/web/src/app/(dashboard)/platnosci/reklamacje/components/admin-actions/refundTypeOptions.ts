import type { PaymentRefund } from '@/lib/payments/schemas';

export const paymentComplaintRefundTypeOptions = [
    { value: 'WITHDRAWAL', label: 'Odstąpienie konsumenckie (14 dni)' },
    { value: 'SCHOOL_CANCELLATION', label: 'Anulowanie przez szkołę' },
    {
        value: 'LATE_CANCELLATION',
        label: 'Rezygnacja po terminie odstąpienia',
    },
] as const satisfies readonly {
    value: PaymentRefund['refundType'];
    label: string;
}[];
