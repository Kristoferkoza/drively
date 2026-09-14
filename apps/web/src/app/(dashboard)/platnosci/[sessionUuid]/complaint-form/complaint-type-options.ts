import type { PaymentComplaintType } from './types';

export const complaintTypeOptions = [
    { value: 'REFUND_REQUEST', label: 'Prośba o zwrot' },
    { value: 'ACCESS_PROBLEM', label: 'Problem z dostępem' },
    { value: 'INVOICE_REQUEST', label: 'Dokument sprzedaży' },
    { value: 'OTHER', label: 'Inna sprawa' },
] as const satisfies readonly {
    value: PaymentComplaintType;
    label: string;
}[];
