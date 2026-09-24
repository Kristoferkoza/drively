import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { redirect } from 'next/navigation';

import { z } from 'zod';

import {
    parseAuthPayload,
    runRedirectingAction,
} from '@/app/(auth)/lib/actions';
import { UNEXPECTED_SERVER_ERROR } from '@/lib/errors';

const catchAll = () => ({ success: false as const, message: 'mapped' });

describe('runRedirectingAction', () => {
    it('rethrows a redirect before the error mapper sees it', async () => {
        await assert.rejects(
            runRedirectingAction(async () => redirect('/panel'), catchAll),
            (error: unknown) =>
                String((error as { digest?: string }).digest).startsWith(
                    'NEXT_REDIRECT',
                ),
        );
    });

    it('answers with the mapped state, or the generic one when unmapped', async () => {
        const fail = async () => {
            throw new Error('boom');
        };

        assert.deepEqual(await runRedirectingAction(fail, catchAll), {
            success: false,
            message: 'mapped',
        });
        assert.deepEqual(await runRedirectingAction(fail, () => undefined), {
            success: false,
            message: UNEXPECTED_SERVER_ERROR,
        });
    });
});

describe('parseAuthPayload', () => {
    const schema = z.object({ name: z.string().min(1) });
    const form = (payload?: string) => {
        const data = new FormData();
        if (payload !== undefined) data.set('payload', payload);
        return data;
    };

    it('reads a valid JSON payload and refuses a missing, broken or invalid one', () => {
        assert.deepEqual(parseAuthPayload(form('{"name":"Ala"}'), schema), {
            name: 'Ala',
        });
        assert.equal(parseAuthPayload(form(), schema), null);
        assert.equal(parseAuthPayload(form('{'), schema), null);
        assert.equal(parseAuthPayload(form('{"name":""}'), schema), null);
    });
});
