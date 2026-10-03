import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    INSTANCE_LIMIT_PER_MINUTE,
    createGeocodingThrottle,
} from '@/lib/geocoding/throttle';

const clock = (start = 0) => {
    let time = start;
    return {
        now: () => time,
        advance: (ms: number) => {
            time += ms;
        },
    };
};

describe('createGeocodingThrottle', () => {
    it('refuses a second request from the same session within a second', () => {
        const time = clock();
        const throttle = createGeocodingThrottle(time.now);

        assert.deepEqual(throttle('school-office'), { allowed: true });
        time.advance(400);
        assert.deepEqual(throttle('school-office'), {
            allowed: false,
            retryAfterSeconds: 1,
        });
        time.advance(600);
        assert.deepEqual(throttle('school-office'), { allowed: true });
    });

    it('lets another session through in the same second', () => {
        const time = clock();
        const throttle = createGeocodingThrottle(time.now);

        assert.deepEqual(throttle('first'), { allowed: true });
        assert.deepEqual(throttle('second'), { allowed: true });
    });

    it('refuses the whole instance above the per-minute ceiling until the oldest request ages out', () => {
        const time = clock();
        const throttle = createGeocodingThrottle(time.now);

        for (let index = 0; index < INSTANCE_LIMIT_PER_MINUTE; index += 1) {
            assert.deepEqual(throttle(`session-${index}`), { allowed: true });
            time.advance(1000);
        }

        // The oldest request is 30 s old, so the window frees up in 30 s.
        assert.deepEqual(throttle('one-more'), {
            allowed: false,
            retryAfterSeconds: 30,
        });
        time.advance(30_000);
        assert.deepEqual(throttle('one-more'), { allowed: true });
    });

    it('does not count a refused request against the session or the instance', () => {
        const time = clock();
        const throttle = createGeocodingThrottle(time.now);

        throttle('school-office');
        time.advance(500);
        throttle('school-office');
        time.advance(500);
        assert.deepEqual(throttle('school-office'), { allowed: true });
    });
});

describe('the geocoding route', () => {
    const source = readFileSync('src/app/api/geokodowanie/route.ts', 'utf8');

    it('keys the throttle on the signed-in user before calling Nominatim', () => {
        const throttleAt = source.indexOf('geocodingThrottle(user.uuid)');
        assert.ok(throttleAt > 0);
        assert.ok(throttleAt < source.indexOf('await fetch('));
    });

    it('answers a refusal with 429 and Retry-After', () => {
        assert.match(source, /status: 429,/);
        assert.match(
            source,
            /'Retry-After': String\(verdict\.retryAfterSeconds\)/,
        );
    });
});
