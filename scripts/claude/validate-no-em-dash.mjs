#!/usr/bin/env node
/**
 * No long dash in text a person reads.
 *
 * The owner's standing rule: a long dash is a well known tell for machine-written
 * prose, so it does not belong in commit messages, PR descriptions, code comments,
 * documentation or UI copy. Replace it with a comma, a colon, parentheses or a full
 * stop and a new sentence.
 *
 * The sweep of 2026-08-09 removed 2594 of them. This file is what keeps the count
 * there, because the writer most likely to bring them back is the agent that wrote
 * most of them in the first place.
 *
 * Three exceptions, each because the dash is not prose:
 *
 * 1. A lone dash as a table cell, `'—'` in JSX or `| — |` in markdown. It stands
 *    for "no value" and a comma there is nonsense. `validate-backlog.mjs` reads the
 *    markdown one as data.
 * 2. The published-template notice. `PUBLISHED_FINGERPRINTS` hashes the label, and
 *    its test says to append the next version rather than edit a published one, so
 *    repunctuating it is the edit that guard forbids.
 * 3. An en dash in a range (`08:00–20:00`). Correct Polish typography, not a tell.
 *    This check never looks at en dashes.
 *
 * Usage: node scripts/claude/validate-no-em-dash.mjs [--fix-list]
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

export const EM_DASH = '—';

const SKIP_DIRS = new Set([
    'node_modules', '.git', '.next', 'dist', 'coverage', '.nx', 'standalone',
    // `.tmp` holds the TypeScript the unit-test run compiles; it is generated
    // output, so a dash there is a copy of one already checked in the source.
    '.tmp',
    // A parallel session's git worktree is a second copy of this repository
    // under `.claude/worktrees/`. Every file in it is already scanned at its
    // real path, and the allow-list is keyed on that path, so scanning the copy
    // reports the four allowed print-template notices as fourteen violations
    // and turns the gate red for whoever happens to have a worktree open.
    'worktrees',
    'runtime', 'private-media', 'media', '__pycache__',
    // Frozen history: a migration is not edited after it ships.
    'migrations',
]);

const EXTENSIONS = /\.(ts|tsx|mjs|js|py|md|css|html)$/;

/** Files allowed to carry the dash, with the reason. */
export const ALLOWED = new Map([
    [
        'apps/backend/apps/schools/services/print_templates.py',
        'notice hashed into PUBLISHED_FINGERPRINTS; editing a published template is what its test forbids',
    ],
    [
        'apps/web/src/lib/print/template-version.ts',
        'the same notice, which has to read identically in both runtimes',
    ],
    [
        'apps/backend/tests/schools/test_print_templates.py',
        'pins the notice above word for word',
    ],
    [
        'scripts/claude/validate-print-template-parity.test.mjs',
        'feeds the notice above to the parity checker',
    ],
    [
        'scripts/claude/validate-no-em-dash.mjs',
        'this file has to name the character it forbids',
    ],
    // Learned the hard way: the sweep of 2026-08-09 replaced the dash inside this
    // hook's own regex, so it began blocking every commit message containing a
    // comma, and its test stopped testing anything.
    [
        '.claude/hooks/pr-policy-guard.mjs',
        'its regex is the character, so replacing it disarms the commit guard',
    ],
    // The dash is inside a quotation of what the screen shows, so replacing it
    // would make the bug report describe a screen that does not exist.
    [
        'docs/audits/uwagi-wlasciciela.md',
        'quotes the dash the payout column actually renders, which is the defect being reported',
    ],
    [
        '.claude/hooks/pr-policy-guard.test.mjs',
        'feeds the guard a body containing the character it must reject',
    ],
]);

/**
 * A dash that is a value, not punctuation.
 *
 * The pair has to match, and the dash has to be the whole content between it.
 * The first version of this check only asked for "some quote-ish character on
 * each side", which let `„1 nieprzeczytanych" — \`UWAGA\`` through: a closing
 * quote on the left, a backtick on the right, and a sentence dash in the middle
 * read as an empty cell.
 */
export const isValueNotProse = (line, index) => {
    const before = line.slice(0, index);
    const after = line.slice(index + 1);

    const opener = /(['"`|>])[ \t]*$/.exec(before)?.[1];
    const closer = /^[ \t]*(['"`|<])/.exec(after)?.[1];
    if (!opener || !closer) return false;

    // `'—'`, `"—"`, `` `—` ``, `| — |`, or `>—<` in JSX.
    if (opener === closer) return true;
    return opener === '>' && closer === '<';
};

export const findDashes = (source) => {
    const found = [];
    for (const [number, line] of source.split('\n').entries()) {
        let at = line.indexOf(EM_DASH);
        while (at !== -1) {
            if (!isValueNotProse(line, at)) {
                found.push({ line: number + 1, text: line.trim() });
            }
            at = line.indexOf(EM_DASH, at + 1);
        }
    }
    return found;
};

const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        if (SKIP_DIRS.has(entry.name)) return [];
        const full = join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
    });

const invokedDirectly =
    process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
    const offenders = [];
    let scanned = 0;

    for (const file of walk('.')) {
        if (!EXTENSIONS.test(file)) continue;
        if (statSync(file).size > 2_000_000) continue;
        const rel = relative('.', file).split(sep).join('/');
        if (ALLOWED.has(rel)) continue;

        let source;
        try {
            source = readFileSync(file, 'utf8');
        } catch {
            continue;
        }
        scanned += 1;
        if (!source.includes(EM_DASH)) continue;

        for (const hit of findDashes(source)) {
            offenders.push(`${rel}:${hit.line}  ${hit.text.slice(0, 110)}`);
        }
    }

    if (offenders.length) {
        console.error(`Długi myślnik w tekście: ${offenders.length}`);
        const shown = process.argv.includes('--fix-list')
            ? offenders
            : offenders.slice(0, 30);
        for (const offender of shown) console.error(`  - ${offender}`);
        if (shown.length < offenders.length) {
            console.error(`  ... i ${offenders.length - shown.length} więcej (--fix-list)`);
        }
        console.error(
            '\nZastąp przecinkiem, dwukropkiem, nawiasem albo kropką i nowym zdaniem.',
        );
        process.exit(1);
    }

    console.log(`Długi myślnik: brak (${scanned} plików, ${ALLOWED.size} z wyjątkiem)`);
}
