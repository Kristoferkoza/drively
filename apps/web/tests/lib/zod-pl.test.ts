import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { z } from 'zod';

import '@/lib/zod-pl';

const messageFor = (schema: z.ZodType, value: unknown): string => {
    const result = schema.safeParse(value);
    assert.equal(
        result.success,
        false,
        'this value was supposed to be rejected',
    );
    return result.error.issues[0]?.message ?? '';
};

describe('the exact messages the audit found on screen', () => {
    it('replaces the vehicle form English with Polish', () => {
        // "Dodaj pojazd", empty form: the fields said "Too small: expected string
        // to have >=2 characters" and ">=1 characters".
        assert.equal(
            messageFor(z.string().min(2), ''),
            'Wpisz co najmniej 2 znaki.',
        );
        assert.equal(
            messageFor(z.string().min(1), ''),
            'To pole jest wymagane.',
        );
    });

    it('replaces "Invalid UUID" under a picker with what to do', () => {
        // The label was "Proponowany instruktor" and nobody had been chosen.
        assert.equal(messageFor(z.uuid(), ''), 'Wybierz pozycję z listy.');
    });

    it('never says NaN when a Polish decimal comma arrives', () => {
        const message = messageFor(z.coerce.number(), '68,5');
        assert.equal(message, 'Podaj liczbę.');
        assert.ok(!message.includes('NaN'));
    });
});

describe('no message names a type, an operator or a library concept', () => {
    const forbidden = [
        'string',
        'number',
        'int',
        'NaN',
        'undefined',
        'UUID',
        'uuid',
        '>=',
        '<=',
        'expected',
        'received',
        '(y/a/e)',
    ];

    const samples: [string, z.ZodType, unknown][] = [
        ['min string', z.string().min(2), ''],
        ['max string', z.string().max(160), 'x'.repeat(200)],
        ['required', z.string(), undefined],
        ['integer', z.coerce.number().int(), '12.5'],
        ['nonnegative', z.coerce.number().nonnegative(), '-5'],
        ['max number', z.coerce.number().max(74), '80'],
        ['email', z.email(), 'nie-mail'],
        ['url', z.url(), 'zzz'],
        ['uuid', z.uuid(), 'zzz'],
        ['enum', z.enum(['A', 'B']), 'C'],
        ['array min', z.array(z.string()).min(1), []],
        ['boolean', z.boolean(), 'tak'],
    ];

    for (const [name, schema, value] of samples) {
        it(`keeps ${name} free of implementation words`, () => {
            const message = messageFor(schema, value);
            for (const word of forbidden) {
                assert.ok(
                    !message.includes(word),
                    `"${message}" leaks "${word}" to the user`,
                );
            }
            assert.ok(
                message.endsWith('.'),
                `"${message}" should be a sentence`,
            );
        });
    }
});

describe('the numeral is inflected', () => {
    it('counts characters the way Polish does', () => {
        // "2 znaków" is as wrong as an English sentence would be.
        assert.equal(
            messageFor(z.string().min(2), ''),
            'Wpisz co najmniej 2 znaki.',
        );
        assert.equal(
            messageFor(z.string().min(5), ''),
            'Wpisz co najmniej 5 znaków.',
        );
        assert.equal(
            messageFor(z.string().min(12), ''),
            'Wpisz co najmniej 12 znaków.',
        );
        assert.equal(messageFor(z.string().max(1), 'ab'), 'Skróć do 1 znaku.');
    });
});

describe('a schema with its own message keeps it', () => {
    it('does not override what somebody wrote deliberately', () => {
        assert.equal(
            messageFor(z.string().min(1, 'Zadanie musi mieć tytuł.'), ''),
            'Zadanie musi mieć tytuł.',
        );
    });
});
