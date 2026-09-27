#!/usr/bin/env node
// File-length gate: a source file in `apps/` or `scripts/` has at most LIMIT lines,
// and the files already longer sit in a baseline that may only shrink, per file
// and against the base ref.
//
// Usage: node scripts/claude/validate-file-length.mjs [--base <ref>] [--write-baseline]
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const LIMIT = 400;
export const BASELINE = 'scripts/claude/file-length-baseline.json';
const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

const SOURCE = /^(apps|scripts)\/.*\.(ts|tsx|mjs|py)$/;
// Owner's exclusions: tests, migrations, the generated `components/ui`
// primitives and the seed's data; a nested `.claude/` is agent tooling, not app code.
const EXCLUDED = [
    /(^|\/)\.claude\//,
    /(^|\/)(tests?|__tests__|e2e|migrations)\//,
    /\.(test|spec)\.(ts|tsx|mjs)$/,
    /(^|\/)(test_[^/]*|conftest)\.py$/,
    /^apps\/web\/src\/components\/ui\//,
    /^apps\/backend\/apps\/common\/demo_seed\//,
];

export const isMeasured = (file) =>
    SOURCE.test(file) && !EXCLUDED.some((pattern) => pattern.test(file));

export const countLines = (text) =>
    text === '' ? 0 : text.split('\n').length - (text.endsWith('\n') ? 1 : 0);

/** Every violation of the limit and the baseline, one sentence each. */
export function lengthViolations(lengths, baseline, limit = LIMIT) {
    const problems = [];
    for (const [file, lines] of Object.entries(lengths)) {
        const allowed = baseline[file];
        if (allowed === undefined && lines > limit) {
            problems.push(`${file}: ${lines} lines, over the ${limit}-line limit`);
        } else if (allowed !== undefined && lines > allowed) {
            problems.push(`${file}: ${lines} lines, grew past its baseline of ${allowed}`);
        }
    }
    for (const [file, allowed] of Object.entries(baseline)) {
        const lines = lengths[file] ?? 0;
        if (lines < allowed) {
            // Keeping the old number would let the file grow back unnoticed.
            problems.push(
                lines > limit
                    ? `${file}: now ${lines} lines, lower its baseline from ${allowed} to ${lines}`
                    : `${file}: now within the limit, remove it from the baseline`,
            );
        }
    }
    return problems;
}

/** Entries that are new in `current` or higher than in `base`. */
export const baselineGrowth = (base, current) =>
    Object.entries(current)
        .filter(([file, lines]) => lines > (base[file] ?? 0))
        .map(([file, lines]) => `${file} (${base[file] ?? 'new'} -> ${lines})`);

function measure() {
    // Untracked files too, or a new file escapes the gate until someone stages it.
    const listed = spawnSync(
        'git',
        ['ls-files', '--cached', '--others', '--exclude-standard', 'apps', 'scripts'],
        { cwd: repoRoot, encoding: 'utf8' },
    );
    const lengths = {};
    for (const file of new Set(listed.stdout.split('\n').filter(isMeasured))) {
        const url = new URL(`../../${file}`, import.meta.url);
        // A tracked file deleted in the working tree is simply gone.
        if (!existsSync(url)) continue;
        // eslint-disable-next-line security/detect-non-literal-fs-filename -- paths come from git ls-files of this repository.
        lengths[file] = countLines(readFileSync(url, 'utf8'));
    }
    return lengths;
}

function readBaseBaseline(ref) {
    const result = spawnSync('git', ['show', `${ref}:${BASELINE}`], { cwd: repoRoot, encoding: 'utf8' });
    // The base ref predates the gate, so there is nothing to grow against.
    return result.status === 0 ? JSON.parse(result.stdout).files : null;
}

function main(argv) {
    const baseIndex = argv.indexOf('--base');
    const baseRef = baseIndex >= 0 ? argv[baseIndex + 1] : 'origin/main';
    const lengths = measure();
    const baselineUrl = new URL(`../../${BASELINE}`, import.meta.url);

    if (argv.includes('--write-baseline')) {
        const files = Object.fromEntries(
            Object.entries(lengths)
                .filter(([, lines]) => lines > LIMIT)
                .sort(([a], [b]) => a.localeCompare(b)),
        );
        writeFileSync(baselineUrl, `${JSON.stringify({ limit: LIMIT, files }, null, 2)}\n`);
        console.log(`FILE_LENGTH baseline written: ${Object.keys(files).length} file(s)`);
        return 0;
    }

    const baseline = JSON.parse(readFileSync(baselineUrl, 'utf8')).files;
    const problems = lengthViolations(lengths, baseline);
    const base = readBaseBaseline(baseRef);
    const grown = base ? baselineGrowth(base, baseline) : [];
    for (const problem of problems) console.error(`FILE LENGTH ${problem}`);
    if (grown.length) {
        console.error(`BASELINE GREW against ${baseRef}: ${grown.join(', ')}`);
        console.error(`${BASELINE} may only shrink; split the file along its responsibilities instead.`);
    }
    const failed = problems.length > 0 || grown.length > 0;
    console.log(
        `FILE_LENGTH ${failed ? 'FAIL' : 'OK'} measured=${Object.keys(lengths).length} baseline=${Object.keys(baseline).length} base=${baseRef}${base ? '' : ' (no baseline on base)'}`,
    );
    return failed ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    process.exit(main(process.argv.slice(2)));
}
