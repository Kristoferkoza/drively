import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { retryOnceAfterRefresh } from '@/server/retry-after-refresh';

const recordSends = (...statuses: number[]) => {
    const sent: (string | undefined)[] = [];
    const send = (refreshedAccess?: string) => {
        sent.push(refreshedAccess);
        const status = statuses[sent.length - 1] ?? 500;
        return Promise.resolve(new Response(null, { status }));
    };
    return { sent, send };
};

const recordRefreshes = (access: string | null) => {
    const refreshes = { count: 0 };
    const refresh = () => {
        refreshes.count += 1;
        return Promise.resolve(access);
    };
    return { refreshes, refresh };
};

describe('retryOnceAfterRefresh', () => {
    it('sends once and never refreshes an answer other than 401', async () => {
        for (const status of [200, 403, 404, 429, 500]) {
            const { sent, send } = recordSends(status);
            const { refreshes, refresh } = recordRefreshes('fresh-access');

            const response = await retryOnceAfterRefresh(send, refresh);

            assert.equal(response.status, status);
            assert.deepEqual(sent, [undefined]);
            assert.equal(refreshes.count, 0);
        }
    });

    it('refreshes once after a 401 and resends with the new token', async () => {
        const { sent, send } = recordSends(401, 200);
        const { refreshes, refresh } = recordRefreshes('fresh-access');

        const response = await retryOnceAfterRefresh(send, refresh);

        assert.equal(response.status, 200);
        assert.deepEqual(sent, [undefined, 'fresh-access']);
        assert.equal(refreshes.count, 1);
    });

    it('answers the first 401 when the refresh yields no token', async () => {
        const { sent, send } = recordSends(401);
        const { refreshes, refresh } = recordRefreshes(null);

        const response = await retryOnceAfterRefresh(send, refresh);

        assert.equal(response.status, 401);
        assert.deepEqual(sent, [undefined]);
        assert.equal(refreshes.count, 1);
    });

    it('does not retry a second time when the resend is refused too', async () => {
        const { sent, send } = recordSends(401, 401);
        const { refreshes, refresh } = recordRefreshes('fresh-access');

        const response = await retryOnceAfterRefresh(send, refresh);

        assert.equal(response.status, 401);
        assert.equal(sent.length, 2);
        assert.equal(refreshes.count, 1);
    });
});
