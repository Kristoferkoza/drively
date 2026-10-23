import type { z } from 'zod';

import type { paymentComplaintSupportStatusSchema } from '@/lib/payments/schemas/complaints';

export type PaymentComplaintSupportStatus = z.infer<
    typeof paymentComplaintSupportStatusSchema
>;
