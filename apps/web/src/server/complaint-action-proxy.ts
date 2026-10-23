import { z } from 'zod';

import { paymentComplaintSchema } from '@/lib/payments/schemas';

import { jsonPostProxy } from './route-proxy';

// Cancel and reopen have no field of their own: the button posts `{}` and the backend answers with the complaint.
export const complaintActionProxy = <TParams>(
    path: (params: TParams) => string,
    failureMessage: string,
) =>
    jsonPostProxy({
        requestSchema: z.object({}),
        responseSchema: paymentComplaintSchema,
        path,
        invalidRequestMessage:
            'Nieprawidłowe żądanie dla zgłoszenia płatności.',
        failureMessage,
    });
