import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

// The student's documents were 720, 850 and 975 px wide on screen. Each print
// shell is one A4 sheet wide, the paper its `@page` prints on.
const SCHOOL = join(
    process.cwd(),
    'src',
    'app',
    '(dashboard)',
    'szkoly',
    '[slug]',
);
const COURSE = join('kursanci', '[courseuuid]');
const PAGES = [
    join(COURSE, 'umowa', 'page.tsx'),
    join(COURSE, 'harmonogram-teorii', 'page.tsx'),
    join(COURSE, 'zaswiadczenie', 'page.tsx'),
    join(COURSE, 'egzamin', '[examuuid]', 'page.tsx'),
    join('shared', 'components', 'DocumentationPrintPage.tsx'),
];
const A4_SHELL =
    /<main className="mx-auto max-w-\[210mm\] space-y-4 p-4 sm:p-6">\s*<style>/;

describe('student print documents share one A4 width', () => {
    for (const page of PAGES) {
        it(`${page} prints from an A4-wide shell`, () => {
            assert.match(readFileSync(join(SCHOOL, page), 'utf8'), A4_SHELL);
        });
    }
});
