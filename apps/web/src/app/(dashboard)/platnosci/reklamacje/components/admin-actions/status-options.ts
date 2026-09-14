import type { PaymentComplaintSupportStatus } from './types';

export const paymentComplaintSupportStatusOptions = [
    { value: 'IN_REVIEW', label: 'Przenieś do weryfikacji' },
    { value: 'RESOLVED', label: 'Oznacz jako rozwiązane' },
    { value: 'REJECTED', label: 'Odrzuć zgłoszenie' },
    { value: 'CANCELLED', label: 'Anuluj zgłoszenie' },
] as const satisfies readonly {
    value: PaymentComplaintSupportStatus;
    label: string;
}[];
