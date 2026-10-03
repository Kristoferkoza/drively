#!/usr/bin/env node
// Copy-paste gate: a clone missing from `.jscpd-baseline.json` fails unless the base ref already
// holds it unrecorded, and a baseline that grew against the base ref fails too.
// Usage: node scripts/claude/validate-code-duplication.mjs [--base <ref>] | --shrink-baseline
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { baseRefFrom, readBaseBaseline } from './shrink-only-baseline.mjs';

export const BASELINE = '.jscpd-baseline.json';
// Each app is scanned apart: web and mobile cannot share a module, so a contract both
// mirror is held by the validate-*-parity scripts, not reported here as a clone.
export const SCAN_GROUPS = [['apps/web/src'], ['apps/mobile/app', 'apps/mobile/src'], ['apps/backend/apps'], ['scripts']];
const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

/** Fingerprints that are new in `current` or recorded more times than in `base`. */
export function baselineGrowth(base, current) {
    const before = base?.fingerprints ?? {};
    return Object.entries(current?.fingerprints ?? {})
        .filter(([fingerprint, count]) => count > (before[fingerprint] ?? 0))
        .map(([fingerprint]) => fingerprint);
}

/** The baseline after a clone left: the old fingerprints the scan still finds, at the lower count. */
export function shrunkBaseline(old, scanned) {
    const fingerprints = {};
    for (const fingerprint of Object.keys(scanned).sort()) {
        const before = old?.fingerprints?.[fingerprint] ?? 0;
        if (before) fingerprints[fingerprint] = Math.min(before, scanned[fingerprint]);
    }
    return { ...old, fingerprints };
}

/** One clone's identity in two trees: what was copied, not where it sits now. */
export const cloneKey = (clone) => `${clone.format}\n${clone.fragment.trim()}`;

/** The clones `current` holds beyond `base`, repeats counted, so a red base cannot hide one more. */
export function introducedClones(current, base) {
    const left = new Map();
    for (const clone of base) left.set(cloneKey(clone), (left.get(cloneKey(clone)) ?? 0) + 1);
    return current.filter((clone) => {
        const remaining = left.get(cloneKey(clone)) ?? 0;
        if (remaining === 0) return true;
        left.set(cloneKey(clone), remaining - 1);
        return false;
    });
}

const JSCPD = createRequire(path.join(repoRoot, 'package.json')).resolve('jscpd/run-jscpd.js');
const SCRATCH = path.join(repoRoot, '.claude', 'runtime', 'jscpd-gate');

/** Clones a tree holds beyond its own baseline, one per pair, each with where it sits. */
function unrecordedClones(root, label) {
    const clones = [];
    for (const [index, paths] of SCAN_GROUPS.entries()) {
        const present = paths.filter((entry) => existsSync(path.join(root, entry)));
        if (!present.length) continue;
        const output = path.join(SCRATCH, `${label}-${index}`);
        rmSync(output, { recursive: true, force: true });
        spawnSync(process.execPath, [JSCPD, '--no-colors', '--reporters', 'json', '--output', output, ...present], {
            cwd: root,
            stdio: 'ignore',
        });
        const report = path.join(output, 'jscpd-report.json');
        if (!existsSync(report)) throw new Error(`jscpd wrote no report for ${present.join(' ')} in ${root}`);
        for (const clone of JSON.parse(readFileSync(report, 'utf8')).duplicates) {
            if (clone.isNew) clones.push({ ...clone, group: present.join('+') });
        }
    }
    return clones;
}

/** The base ref's scan roots and jscpd files, unpacked where jscpd reads them as a tree of their own. */
function checkoutBase(ref) {
    const root = path.join(SCRATCH, 'base');
    rmSync(root, { recursive: true, force: true });
    mkdirSync(root, { recursive: true });
    const wanted = [...SCAN_GROUPS.flat(), '.jscpd.json', BASELINE].filter(
        (entry) => spawnSync('git', ['cat-file', '-e', `${ref}:${entry}`], { cwd: repoRoot }).status === 0,
    );
    const archive = path.join(SCRATCH, 'base.tar');
    const packed = spawnSync('git', ['archive', '--format=tar', '-o', archive, ref, '--', ...wanted], {
        cwd: repoRoot,
        encoding: 'utf8',
    });
    if (packed.status !== 0) throw new Error(`git archive ${ref} failed: ${packed.stderr}`);
    // Relative, because GNU tar reads the `C:` of an absolute Windows path as a remote host.
    const unpacked = spawnSync('tar', ['-xf', 'base.tar', '-C', 'base'], { cwd: SCRATCH, encoding: 'utf8' });
    if (unpacked.status !== 0) throw new Error(`tar could not unpack ${archive}: ${unpacked.stderr}`);
    return root;
}

const describe = (clone) =>
    `${clone.group}: ${clone.firstFile.name}:${clone.firstFile.start}-${clone.firstFile.end} = ` +
    `${clone.secondFile.name}:${clone.secondFile.start}-${clone.secondFile.end} (${clone.lines} lines)`;

// jscpd's own --update-baseline scans everything at once and would record the cross-app clones.
function shrinkBaseline() {
    const scanned = {};
    // Relative and space-free, since the Windows shell would split a temp path with a space.
    const scratch = '.claude/runtime';
    mkdirSync(path.join(repoRoot, scratch), { recursive: true });
    for (const [index, paths] of SCAN_GROUPS.entries()) {
        const relative = `${scratch}/jscpd-shrink-${index}.json`;
        const file = path.join(repoRoot, relative);
        rmSync(file, { force: true });
        spawnSync('pnpm', ['exec', 'jscpd', '--no-colors', '--baseline', relative, '--update-baseline', ...paths], {
            cwd: repoRoot,
            stdio: 'ignore',
            shell: process.platform === 'win32',
        });
        if (!existsSync(file)) throw new Error(`jscpd wrote no baseline for ${paths.join(' ')}`);
        for (const [fingerprint, count] of Object.entries(JSON.parse(readFileSync(file, 'utf8')).fingerprints ?? {})) {
            scanned[fingerprint] = (scanned[fingerprint] ?? 0) + count;
        }
        rmSync(file, { force: true });
    }
    const target = path.join(repoRoot, BASELINE);
    const old = JSON.parse(readFileSync(target, 'utf8'));
    const next = shrunkBaseline(old, scanned);
    writeFileSync(target, `${JSON.stringify(next, null, 2)}\n`);
    console.log(`BASELINE ${Object.keys(old.fingerprints).length} -> ${Object.keys(next.fingerprints).length} fingerprints`);
    return 0;
}

function main(argv) {
    if (argv.includes('--shrink-baseline')) return shrinkBaseline();
    const baseRef = baseRefFrom(argv);

    let failed = false;
    const current = unrecordedClones(repoRoot, 'current');
    const onBase = unrecordedClones(checkoutBase(baseRef), 'base');
    const introduced = introducedClones(current, onBase);
    for (const clone of current.filter((entry) => !introduced.includes(entry))) {
        console.warn(`ALREADY ON ${baseRef}, not recorded: ${describe(clone)}`);
    }
    for (const clone of introduced) console.error(`NEW CLONE ${describe(clone)}`);
    if (introduced.length) {
        failed = true;
        console.error('Extract the repeated code into one shared place instead of copying it.');
    }

    const base = readBaseBaseline(baseRef, BASELINE);
    if (base) {
        const current = JSON.parse(readFileSync(new URL(`../../${BASELINE}`, import.meta.url), 'utf8'));
        const grown = baselineGrowth(base, current);
        if (grown.length) {
            failed = true;
            console.error(`BASELINE GREW against ${baseRef} by ${grown.length} fingerprint(s): ${grown.join(', ')}`);
            console.error(`${BASELINE} may only shrink; remove the clone rather than recording it.`);
        }
    }
    console.log(`CODE_DUPLICATION ${failed ? 'FAIL' : 'OK'} base=${baseRef}${base ? '' : ' (no baseline on base)'}`);
    return failed ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    process.exit(main(process.argv.slice(2)));
}
