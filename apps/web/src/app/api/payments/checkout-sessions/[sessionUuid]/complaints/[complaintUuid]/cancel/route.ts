import { paymentsApiPaths } from '@/server/api-paths/payments';
import { complaintActionProxy } from '@/server/complaint-action-proxy';

export const dynamic = 'force-dynamic';

export const POST = complaintActionProxy(
    (params: { sessionUuid: string; complaintUuid: string }) =>
        paymentsApiPaths.checkoutSessionComplaintCancel.format(params),
    'Nie udało się anulować zgłoszenia płatności.',
);
