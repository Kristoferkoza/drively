import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseApiErrorResponse } from '@/lib/api-errors';
import {
    describeWait,
    isSafeReturnPath,
    parseWaitSeconds,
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

describe('isSafeReturnPath', () => {
    it('follows only a path on this site', () => {
        assert.equal(isSafeReturnPath('/szkoly/warszawa-autowera'), true);
        assert.equal(isSafeReturnPath('/'), true);
    });

    it('refuses anything that could carry the user off the product', () => {
        // Without this the notice screen is an open redirect.
        assert.equal(isSafeReturnPath('//evil.example'), false);
        assert.equal(isSafeReturnPath('https://evil.example'), false);
        assert.equal(isSafeReturnPath('szkoly'), false);
        assert.equal(isSafeReturnPath(undefined), false);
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
