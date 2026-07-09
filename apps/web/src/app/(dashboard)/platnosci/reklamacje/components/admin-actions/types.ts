import type { PaymentComplaint } from '@/lib/payments/schemas';

export type PaymentComplaintSupportStatus = Extract<
    PaymentComplaint['status'],
    'IN_REVIEW' | 'RESOLVED' | 'REJECTED' | 'CANCELLED'
>;
