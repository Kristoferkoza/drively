#!/usr/bin/env node
// Copy-paste gate: jscpd with `.jscpd.json` rejects any clone missing from
// `.jscpd-baseline.json`, and this script also rejects a baseline that grew
// against the base ref, so the recorded clones can only be removed.
//
// Usage: node scripts/claude/validate-code-duplication.mjs [--base <ref>]
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { baseRefFrom, readBaseBaseline } from './shrink-only-baseline.mjs';

export const BASELINE = '.jscpd-baseline.json';
const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

/** Fingerprints that are new in `current` or recorded more times than in `base`. */
export function baselineGrowth(base, current) {
    const before = base?.fingerprints ?? {};
    return Object.entries(current?.fingerprints ?? {})
        .filter(([fingerprint, count]) => count > (before[fingerprint] ?? 0))
        .map(([fingerprint]) => fingerprint);
}

function main(argv) {
    const baseRef = baseRefFrom(argv);

    const scan = spawnSync('pnpm', ['exec', 'jscpd', '--fail-on-new-clones', '--no-colors'], {
        cwd: repoRoot,
        stdio: 'inherit',
        shell: process.platform === 'win32',
    });
    let failed = scan.status !== 0;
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
