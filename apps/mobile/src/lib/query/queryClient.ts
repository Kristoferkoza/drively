import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/lib/api/client';

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            // A 4xx is the server's answer and repeating it only delays the message;
            // a network failure (status 0) and a 5xx get their one retry.
            retry: (failureCount, error) => {
                if (
                    error instanceof ApiError &&
                    error.status >= 400 &&
                    error.status < 500
                ) {
                    return false;
                }
                return failureCount < 1;
            },
            staleTime: 30_000,
            // Offline requests fail instead of pausing: theory falls back to its
            // downloaded pack on a NetworkError, and a paused query renders as empty.
            networkMode: 'always',
            // React Query turns this off by default under `networkMode: 'always'`.
            refetchOnReconnect: true,
        },
        // A paused mutation would resume on reconnect, hours after the tap.
        mutations: { networkMode: 'always' },
    },
});
