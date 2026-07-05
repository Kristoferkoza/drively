import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const LOCALES = ['pl', 'uk', 'de', 'en'] as const;

type Json = { [key: string]: Json | string } | string;

function flattenKeys(value: Json, prefix = ''): string[] {
    if (typeof value === 'string') return [prefix];

    return Object.entries(value).flatMap(([key, child]) => {
        const nextPrefix = prefix ? `${prefix}.${key}` : key;

        return flattenKeys(child, nextPrefix);
    });
}

function loadKeys(locale: string): Set<string> {
    const file = path.join(process.cwd(), 'messages', `${locale}.json`);
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- sciezka budowana ze statycznej listy LOCALES, nie z danych uzytkownika
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as Json;

    return new Set(flattenKeys(parsed));
}

describe('parzystosc kluczy katalogow i18n', () => {
    const baseKeys = loadKeys('pl');

    for (const locale of LOCALES.filter((entry) => entry !== 'pl')) {
        it(`${locale}.json ma identyczny zbior kluczy co pl.json`, () => {
            const localeKeys = loadKeys(locale);
            const missing = [...baseKeys].filter((key) => !localeKeys.has(key));
            const extra = [...localeKeys].filter((key) => !baseKeys.has(key));

            assert.deepEqual({ missing, extra }, { missing: [], extra: [] });
        });
    }
});
