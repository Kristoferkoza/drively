import 'server-only';

import { throwApiErrorResponse } from '@/lib/api-errors';

const DRIVER_ZONE_MUTATION_ERROR_MESSAGE =
    'Nie udało się zapisać zmian w Strefie kierowcy.';

export const ensureDriverZoneMutationResponse = async (
    response: Response,
    fallback = DRIVER_ZONE_MUTATION_ERROR_MESSAGE,
): Promise<void> => {
    if (!response.ok) {
        await throwApiErrorResponse(response, fallback);
    }
};
