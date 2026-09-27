import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { parseApiErrorResponse } from '@/lib/api-errors';
import {
    describeWait,
    parseWaitSeconds,
    resolveReturnPath,
} from '@/lib/rate-limit-copy';

describe('describeWait', () => {
    it('rounds up so the reader never returns too early', () => {
        // 61 seconds shown as "1 minute" sends them back one second short and the
        // retry fails for the same reason as the first attempt.
        assert.equal(describeWait(61), 'Spróbuj ponownie za 2 minuty.');
        assert.equal(describeWait(3601), 'Spróbuj ponownie za 2 godziny.');
    });

    it('inflects the Polish numeral', () => {
        assert.equal(describeWait(1), 'Spróbuj ponownie za 1 sekundę.');
        assert.equal(describeWait(3), 'Spróbuj ponownie za 3 sekundy.');
        assert.equal(describeWait(30), 'Spróbuj ponownie za 30 sekund.');
        assert.equal(describeWait(60), 'Spróbuj ponownie za 1 minutę.');
        assert.equal(describeWait(180), 'Spróbuj ponownie za 3 minuty.');
        assert.equal(describeWait(600), 'Spróbuj ponownie za 10 minut.');
    });

    it('says "in a moment" rather than inventing a duration', () => {
        assert.equal(describeWait(null), 'Spróbuj ponownie za chwilę.');
        assert.equal(describeWait(0), 'Spróbuj ponownie za chwilę.');
    });
});

describe('parseWaitSeconds', () => {
    it('accepts a count of seconds and rejects everything else', () => {
        assert.equal(parseWaitSeconds('83109'), 83109);
        assert.equal(parseWaitSeconds('0'), 0);
        assert.equal(parseWaitSeconds(undefined), null);
        assert.equal(parseWaitSeconds(''), null);
        assert.equal(parseWaitSeconds('wkrótce'), null);
        assert.equal(parseWaitSeconds('-5'), null);
    });
});

describe('resolveReturnPath', () => {
    it('returns the reader to the page the limit interrupted', () => {
        assert.equal(
            resolveReturnPath('/szkoly/warszawa-autowera?miasto=1', false),
            '/szkoly/warszawa-autowera?miasto=1',
        );
        assert.equal(resolveReturnPath('/kalendarz', true), '/kalendarz');
    });

    it('sends a guest without a return address to the public home', () => {
        assert.equal(resolveReturnPath(undefined, false), '/');
    });

    it('sends a signed-in reader without a return address to the panel', () => {
        assert.equal(resolveReturnPath(undefined, true), '/strona-glowna');
    });

    it('refuses anything that could carry the user off the product', () => {
        // Without this the notice screen is an open redirect.
        for (const raw of [
            '//evil.example',
            'https://evil.example',
            'szkoly',
        ]) {
            assert.equal(resolveReturnPath(raw, false), '/');
            assert.equal(resolveReturnPath(raw, true), '/strona-glowna');
        }
    });
});

describe('a throttled write', () => {
    it('is described in Polish with a wait, not in the backend own words', async () => {
        // The backend answers "Żądanie zostało zdławione. Expected available in
        // 120 seconds." - half English, and counted in seconds.
        const response = new Response(
            JSON.stringify({
                detail: 'Żądanie zostało zdławione. Expected available in 120 seconds.',
            }),
            { status: 429, headers: { 'retry-after': '120' } },
        );

        const parsed = await parseApiErrorResponse(response, 'Nie udało się.');

        assert.equal(
            parsed.message,
            'Za dużo zapytań w krótkim czasie. Spróbuj ponownie za 2 minuty.',
        );
        assert.ok(!parsed.message.includes('Expected available'));
    });

    it('still names the limit when the server sent no wait', async () => {
        const response = new Response(JSON.stringify({ detail: 'throttled' }), {
            status: 429,
        });

        const parsed = await parseApiErrorResponse(response, 'Nie udało się.');

        assert.equal(
            parsed.message,
            'Za dużo zapytań w krótkim czasie. Spróbuj ponownie za chwilę.',
        );
    });

    it('leaves every other status to the existing parser', async () => {
        const response = new Response(
            JSON.stringify({ detail: 'Podaj nazwę oddziału.' }),
            { status: 400 },
        );

        const parsed = await parseApiErrorResponse(response, 'Nie udało się.');

        assert.equal(parsed.message, 'Podaj nazwę oddziału.');
    });
});

describe('the redirect to the notice', () => {
    it('carries the address the limit interrupted', () => {
        // Literal path relative to the runner's cwd (`apps/web`).
        const helper = readFileSync('src/server/rate-limit.ts', 'utf8');

        assert.match(helper, /\(await headers\(\)\)\.get\('x-pathname'\)/);
        assert.match(helper, /params\.set\('wroc', returnPath\)/);
    });
});

describe('the way back from the notice', () => {
    it('is not prefetched while the limit still holds', () => {
        // Literal path relative to the runner's cwd (`apps/web`).
        const page = readFileSync('src/app/limit-zapytan/page.tsx', 'utf8');

        assert.match(page, /<Link href=\{back\} prefetch=\{false\}>/);
    });
});
