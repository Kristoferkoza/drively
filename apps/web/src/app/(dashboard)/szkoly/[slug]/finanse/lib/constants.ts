import type { SelectOption } from '@/components/select';

import {
    getPaymentStatusFilterLabel,
    paymentStatusValues,
} from '@/lib/status/payments';

export const financeStatusOptions: SelectOption[] = paymentStatusValues.map(
    (value) => ({
        value,
        label: getPaymentStatusFilterLabel(value),
    }),
);
