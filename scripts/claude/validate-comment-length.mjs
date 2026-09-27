#!/usr/bin/env node
// Comment gate: a comment block (a run of `//` or `#` lines, a `/* */` block, a Python docstring)
// carries at most LIMIT lines of text; the blocks already longer sit in a baseline that may only shrink.
//
// Usage: node scripts/claude/validate-comment-length.mjs [--base <ref>] [--write-baseline]
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { baseRefFrom, readBaseBaseline, reportShrinkOnly } from './shrink-only-baseline.mjs';

export const LIMIT = 3;
export const BASELINE = 'scripts/claude/comment-length-baseline.json';
const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

const SOURCE = /^(apps\/|scripts\/|\.claude\/hooks\/).*\.(ts|tsx|mjs|py)$/;
const EXCLUDED = [
    // A `.claude/` nested in an app is vendored agent tooling.
    /\/\.claude\//,
    /(^|\/)migrations\//,
    /^apps\/web\/src\/components\/ui\//,
];
// The reason above an `eslint-disable` and a `@knipignore` are read by tools, so they stay whole.
const DIRECTIVE = /eslint-disable|@knipignore/;

export const isMeasured = (file) => SOURCE.test(file) && !EXCLUDED.some((pattern) => pattern.test(file));

const fingerprint = (lines) =>
    createHash('sha1').update(lines.join('\n')).digest('hex').slice(0, 12);

const scriptText = (line) =>
    line
        .trim()
        .replace(/^\{?\/\*\*?/, '')
        .replace(/\*\/\}?$/, '')
        .replace(/^\/\/+/, '')
        .replace(/^\*(?!\/)/, '')
        .trim();

const pythonText = (line) =>
    line
        .trim()
        .replace(/^#+/, '')
        .replace(/^[rRuUbB]?("""|''')/, '')
        .replace(/("""|''')$/, '')
        .trim();

function scriptBlocks(lines) {
    const blocks = [];
    for (let i = 0; i < lines.length; i += 1) {
        const trimmed = lines[i].trim();
        let end = i;
        if (trimmed.startsWith('//')) {
            while (end + 1 < lines.length && lines[end + 1].trim().startsWith('//')) end += 1;
        } else if (/^\{?\/\*/.test(trimmed)) {
            while (end + 1 < lines.length && !lines[end].includes('*/')) end += 1;
        } else {
            continue;
        }
        blocks.push({ start: i, end, text: lines.slice(i, end + 1).map(scriptText) });
        i = end;
    }
    return blocks;
}

const DOCSTRING_OPEN = /^[rRuUbB]?("""|''')/;

function pythonBlocks(lines) {
    const blocks = [];
    let previousCode = '';
    for (let i = 0; i < lines.length; i += 1) {
        const trimmed = lines[i].trim();
        let end = i;
        const quote = trimmed.match(DOCSTRING_OPEN)?.[1];
        if (trimmed.startsWith('#') && !(i === 0 && trimmed.startsWith('#!'))) {
            while (end + 1 < lines.length && lines[end + 1].trim().startsWith('#')) end += 1;
        } else if (quote && (previousCode === '' || previousCode.endsWith(':'))) {
            // A docstring opens a module, class or function; a string elsewhere is code.
            const rest = trimmed.replace(DOCSTRING_OPEN, '');
            if (!rest.includes(quote)) {
                while (end + 1 < lines.length && !lines[end + 1].includes(quote)) end += 1;
                end = Math.min(end + 1, lines.length - 1);
            }
        } else {
            if (trimmed) previousCode = trimmed;
            continue;
        }
        blocks.push({ start: i, end, text: lines.slice(i, end + 1).map(pythonText) });
        if (quote) previousCode = lines[end].trim();
        i = end;
    }
    return blocks;
}

/** Blocks longer than LIMIT lines of text, each with its 1-based line and fingerprint. */
export function longBlocks(file, text) {
    const lines = text.split(/\r?\n/);
    const blocks = file.endsWith('.py') ? pythonBlocks(lines) : scriptBlocks(lines);
    return blocks
        .filter((block) => !block.text.some((line) => DIRECTIVE.test(line)))
        .filter((block) => !DIRECTIVE.test(lines[block.end + 1] ?? ''))
        .map((block) => ({ ...block, text: block.text.filter(Boolean) }))
        .filter((block) => block.text.length > LIMIT)
        .map((block) => ({ line: block.start + 1, lines: block.text.length, id: fingerprint(block.text) }));
}

/** Files a `validate-*.mjs` names by path: their comments may be what the validator reads. */
export function parsedByValidators(validatorSources, exists) {
    const parsed = new Set();
    for (const source of validatorSources) {
        for (const match of source.matchAll(/['"`]((?:apps|scripts)\/[^'"`\s]+?\.(?:ts|tsx|mjs|py))['"`]/g)) {
            if (exists(match[1])) parsed.add(match[1]);
        }
    }
    return parsed;
}

const tally = (ids) => ids.reduce((counts, id) => counts.set(id, (counts.get(id) ?? 0) + 1), new Map());

/** Every violation of the limit and the baseline, one sentence each. */
export function commentViolations(found, baseline) {
    const problems = [];
    for (const [file, blocks] of Object.entries(found)) {
        const allowed = tally(baseline[file] ?? []);
        for (const block of blocks) {
            const left = allowed.get(block.id) ?? 0;
            if (left > 0) allowed.set(block.id, left - 1);
            else problems.push(`${file}:${block.line}: a ${block.lines}-line comment block, over the ${LIMIT}-line limit`);
        }
    }
    for (const [file, ids] of Object.entries(baseline)) {
        const present = tally((found[file] ?? []).map((block) => block.id));
        const gone = [...tally(ids)].reduce((sum, [id, count]) => sum + Math.max(0, count - (present.get(id) ?? 0)), 0);
        // Keeping a stale entry would let the same text come back unnoticed.
        if (gone) problems.push(`${file}: ${gone} baseline block(s) no longer present, rewrite the baseline`);
    }
    return problems;
}

/** Entries that are new in `current` against `base`. */
export function baselineGrowth(base, current) {
    return Object.entries(current).flatMap(([file, ids]) => {
        const before = tally(base[file] ?? []);
        return [...tally(ids)]
            .filter(([id, count]) => count > (before.get(id) ?? 0))
            .map(([id]) => `${file} (${id})`);
    });
}

function measure() {
    const listed = spawnSync(
        'git',
        ['ls-files', '--cached', '--others', '--exclude-standard', 'apps', 'scripts', '.claude/hooks'],
        { cwd: repoRoot, encoding: 'utf8' },
    );
    const validators = readdirSync(new URL('.', import.meta.url))
        .filter((name) => /^validate-.*\.mjs$/.test(name) && !name.endsWith('.test.mjs'))
        .map((name) => readFileSync(new URL(name, import.meta.url), 'utf8'));
    const exists = (file) => existsSync(new URL(`../../${file}`, import.meta.url));
    const parsed = parsedByValidators(validators, exists);
    const found = {};
    for (const file of new Set(listed.stdout.split('\n').filter(isMeasured))) {
        if (parsed.has(file) || !exists(file)) continue;
        // eslint-disable-next-line security/detect-non-literal-fs-filename -- paths come from git ls-files of this repository.
        const blocks = longBlocks(file, readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'));
        if (blocks.length) found[file] = blocks;
    }
    return found;
}

function main(argv) {
    const baseRef = baseRefFrom(argv);
    const found = measure();
    const baselineUrl = new URL(`../../${BASELINE}`, import.meta.url);

    if (argv.includes('--write-baseline')) {
        const files = Object.fromEntries(
            Object.entries(found)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([file, blocks]) => [file, blocks.map((block) => block.id).sort()]),
        );
        writeFileSync(baselineUrl, `${JSON.stringify({ limit: LIMIT, files }, null, 2)}\n`);
        const count = Object.values(files).reduce((sum, ids) => sum + ids.length, 0);
        console.log(`COMMENT_LENGTH baseline written: ${count} block(s) in ${Object.keys(files).length} file(s)`);
        return 0;
    }

    const baseline = JSON.parse(readFileSync(baselineUrl, 'utf8')).files;
    const problems = commentViolations(found, baseline);
    const base = readBaseBaseline(baseRef, BASELINE)?.files ?? null;
    const blocks = Object.values(found).reduce((sum, list) => sum + list.length, 0);
    return reportShrinkOnly({
        gate: 'COMMENT_LENGTH',
        problems,
        grown: base ? baselineGrowth(base, baseline) : [],
        baseRef,
        base,
        baseline: BASELINE,
        remedy: 'say it in one line instead.',
        counts: `blocks=${blocks} files=${Object.keys(found).length}`,
    });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    process.exit(main(process.argv.slice(2)));
}
