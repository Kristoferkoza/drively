import { paymentsApiPaths } from '@/server/api-paths/payments';
import { complaintActionProxy } from '@/server/complaint-action-proxy';

export const dynamic = 'force-dynamic';

export const POST = complaintActionProxy(
    (params: { complaintUuid: string }) =>
        paymentsApiPaths.paymentComplaintAdminReopen.format(params),
    'Nie udało się otworzyć reklamacji ponownie.',
);
