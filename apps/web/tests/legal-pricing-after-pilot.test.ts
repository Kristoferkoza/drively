import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

// The owner's decision of 2026-10-08: free until the end of 2027, then paid, with three
// months' notice, and no amount. Three documents say it; they must say the same thing.
const PLACES = [
    'src/app/(landing)/regulamin/lib/content.tsx',
    'src/app/(landing)/polityka-zwrotow/lib/content.tsx',
    'src/app/(public)/dla-szkol-jazdy/page.tsx',
];

const read = (file: string) =>
    readFileSync(path.join(process.cwd(), file), 'utf8').replace(/\s+/g, ' ');

describe('pricing after the pilot', () => {
    it('is stated with the same end date and the same notice everywhere', () => {
        for (const place of PLACES) {
            const text = read(place);
            assert.match(text, /do końca 2027/, place);
            assert.match(text, /z trzymiesięcznym wyprzedzeniem/, place);
        }
    });

    it('names no amount', () => {
        for (const place of PLACES) {
            assert.doesNotMatch(
                read(place),
                /\d+\s*zł\s*(\/|na|miesięcznie)/,
                place,
            );
        }
    });
});
