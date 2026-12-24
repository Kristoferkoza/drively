import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

// The project is finished and runs as a demonstration, so no public page may sell it, name a
// future price or promise that somebody calls back.
const PLACES = [
    'src/app/(landing)/regulamin/lib/content.tsx',
    'src/app/(landing)/polityka-zwrotow/lib/content.tsx',
    'src/app/(landing)/components/DemoAccountsSection.tsx',
    'src/app/(public)/dla-szkol-jazdy/page.tsx',
    'src/app/(public)/dla-szkol-jazdy/components/SchoolLeadForm.tsx',
];

const read = (file: string) =>
    readFileSync(path.join(process.cwd(), file), 'utf8').replace(/\s+/g, ' ');

describe('public pages describe a demonstration', () => {
    it('promise neither a price nor a call', () => {
        for (const place of PLACES) {
            assert.doesNotMatch(
                read(place),
                /do końca 20\d\d|staje się odpłatny|dnia roboczego|\d+\s*zł\s*(\/|na|miesięcznie)/,
                place,
            );
        }
    });

    it('say so where a visitor could take it for a service', () => {
        for (const place of [PLACES[0], PLACES[2], PLACES[3]]) {
            assert.ok(place);
            assert.match(read(place), /projekt(em)? demonstracyjny(m)?/, place);
        }
    });
});
