import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { SESSION_FLAG_COOKIE, hasSessionFlag } from '@/lib/auth/cookies';

describe('session flag', () => {
    it('is absent for a visitor with no cookies', () => {
        assert.equal(hasSessionFlag(undefined), false);
        assert.equal(hasSessionFlag(''), false);
    });

    it('is found among other cookies', () => {
        assert.equal(
            hasSessionFlag(`theme=dark; ${SESSION_FLAG_COOKIE}=1; other=x`),
            true,
        );
    });

    it('is found when it comes first or last', () => {
        assert.equal(
            hasSessionFlag(`${SESSION_FLAG_COOKIE}=1; theme=dark`),
            true,
        );
        assert.equal(
            hasSessionFlag(`theme=dark; ${SESSION_FLAG_COOKIE}=1`),
            true,
        );
    });

    it('does not match a cookie whose name merely ends the same way', () => {
        assert.equal(hasSessionFlag(`not_${SESSION_FLAG_COOKIE}=1`), false);
    });

    it('does not match a cleared flag', () => {
        assert.equal(hasSessionFlag(`${SESSION_FLAG_COOKIE}=`), false);
        assert.equal(hasSessionFlag(`${SESSION_FLAG_COOKIE}=0`), false);
    });
});
