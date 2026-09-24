import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { z } from 'zod';

import { toValidationResult } from '@/lib/forms/to-validation-result';

const schema = z.object({
    code: z.string().min(3, { error: 'Za krótki kod.' }),
});

describe('toValidationResult', () => {
    it('passes the parsed data through', () => {
        assert.deepEqual(
            toValidationResult(schema.safeParse({ code: 'abc' })),
            {
                success: true,
                data: { code: 'abc' },
            },
        );
    });

    it('refuses without a message when no fallback is given', () => {
        assert.deepEqual(toValidationResult(schema.safeParse({ code: 'a' })), {
            success: false,
        });
    });

    it('carries the first issue wording when a fallback is given', () => {
        assert.deepEqual(
            toValidationResult(
                schema.safeParse({ code: 'a' }),
                'Niepoprawny kod.',
            ),
            { success: false, message: 'Za krótki kod.' },
        );
    });

    it('falls back when the refusal carries no issue', () => {
        assert.deepEqual(
            toValidationResult({ success: false }, 'Niepoprawny kod.'),
            { success: false, message: 'Niepoprawny kod.' },
        );
    });
});
