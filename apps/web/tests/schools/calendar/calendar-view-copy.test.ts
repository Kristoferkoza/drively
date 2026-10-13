import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// Page headers and metadata are plain strings in the page modules, so they are read as text.
const page = (file: string): string =>
    readFileSync(`src/app/(dashboard)/${file}`, 'utf8');

describe('calendar and settings copy follows the view', () => {
    it('my calendar subtitle names no role and no "in one place"', () => {
        const source = page('kalendarz/page.tsx');

        assert.doesNotMatch(source, /jako kursant|jako instruktor/);
        assert.doesNotMatch(source, /w jednym miejscu/);
        assert.doesNotMatch(source, /description="[^"]* - /);
    });

    it('the school calendar promises no lessons and labels its own legend', () => {
        const source = page('szkoly/[slug]/szkola/kalendarz/page.tsx');

        assert.doesNotMatch(source, /lekcje/);
        assert.match(source, /label: 'Zamknięcia i dodatkowe terminy'/);
    });

    it('the preferences description mentions visibility only with the marketplace', () => {
        const source = page('szkoly/[slug]/szkola/preferencje/page.tsx');

        assert.match(
            source,
            /isModuleEnabled\('marketplace'\)\s*\?\s*'Ustaw widoczność[^']*'\s*:\s*'Ustaw, z jakim wyprzedzeniem[^']*'/,
        );
    });
});
