import { MutationObserver, onlineManager } from '@tanstack/react-query';

import { NetworkError } from '@/lib/api/client';

import { queryClient } from './queryClient';

describe('queryClient', () => {
    beforeEach(() => onlineManager.setOnline(false));
    afterEach(() => onlineManager.setOnline(true));

    it('still runs a query offline, so the screen gets the network error', async () => {
        const queryFn = jest.fn().mockRejectedValue(new NetworkError());

        await expect(
            queryClient.fetchQuery({
                queryKey: ['offline-probe'],
                queryFn,
                retry: false,
            }),
        ).rejects.toBeInstanceOf(NetworkError);
        expect(queryFn).toHaveBeenCalled();
    });

    it('refetches stale data when the network comes back', () => {
        const options = queryClient.defaultQueryOptions({
            queryKey: ['reconnect-probe'],
        });

        expect(options.refetchOnReconnect).toBe(true);
    });

    it('still runs a mutation offline instead of queueing it for later', async () => {
        const mutationFn = jest.fn().mockRejectedValue(new NetworkError());
        const observer = new MutationObserver(queryClient, { mutationFn });

        await expect(observer.mutate(undefined)).rejects.toBeInstanceOf(
            NetworkError,
        );
        expect(mutationFn).toHaveBeenCalled();
    });
});
