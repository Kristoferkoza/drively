#!/usr/bin/env node
// Copy-paste gate: jscpd rejects a clone missing from `.jscpd-baseline.json`, and a baseline
// that grew against the base ref is rejected too.
// Usage: node scripts/claude/validate-code-duplication.mjs [--base <ref>] | --shrink-baseline
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
    for (const paths of SCAN_GROUPS) {
        const scan = spawnSync('pnpm', ['exec', 'jscpd', '--fail-on-new-clones', '0', '--no-colors', ...paths], {
            cwd: repoRoot,
            stdio: 'inherit',
            shell: process.platform === 'win32',
        });
        if (scan.status !== 0) failed = true;
    }
    if (failed) {
        console.error('\nNEW CLONE: extract the repeated code into one shared place instead of copying it.');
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
