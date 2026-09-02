import 'server-only';

import { backendUrl } from '@/server';
import { supportApiPaths } from '@/server/api-paths/support';
import { REQUEST_ID_HEADER, getCorrelationId } from '@/server/correlation';
import { getRequestHeaders } from '@/server/headers';
import { readMutation } from '@/server/read-mutation';

import {
    rawSupportReportSchema,
    type SupportReport,
    type SupportReportFormInput,
    type SupportSurface,
} from './schemas';

export interface SupportReportMutationResult {
    report: SupportReport | null;
    errorMessage?: string;
}

interface SupportReportSubmission extends SupportReportFormInput {
    surface: SupportSurface;
    route: string;
}

const REPORT_ERROR_MESSAGE =
    'Nie udało się wysłać zgłoszenia. Spróbuj ponownie.';

/**
 * Forwards the caller's token when there is one and omits it when there is
 * not: the endpoint is AllowAny, and `api.post` would answer a synthetic 401
 * before the request ever reached the backend, the same reasoning as the
 * funnel route (`app/api/funnel/route.ts`).
 */
export const postSupportReport = async (
    input: SupportReportSubmission,
): Promise<SupportReportMutationResult> => {
    const correlationId = await getCorrelationId();
    const headers = (await getRequestHeaders({ json: true })) ?? {
        Accept: 'application/json',
        'Content-Type': 'application/json',
    };

    const response = await fetch(backendUrl(supportApiPaths.reports.format()), {
        method: 'POST',
        headers: { ...headers, [REQUEST_ID_HEADER]: correlationId },
        body: JSON.stringify({ ...input, correlationId }),
        cache: 'no-store',
    });

    return readMutation(response, {
        key: 'report',
        parse: (raw) => rawSupportReportSchema.parse(raw),
        fallbackMessage: REPORT_ERROR_MESSAGE,
        failureCode: 'SUPPORT_REPORT_FAILED',
    });
};
