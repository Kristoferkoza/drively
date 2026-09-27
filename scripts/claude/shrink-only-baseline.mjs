// A shrink-only gate compares its baseline with the one on the base ref, so an entry cannot be added quietly.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

export function baseRefFrom(argv) {
    const index = argv.indexOf('--base');
    return index >= 0 ? argv[index + 1] : 'origin/main';
}

export function readBaseBaseline(ref, file) {
    const result = spawnSync('git', ['show', `${ref}:${file}`], { cwd: repoRoot, encoding: 'utf8' });
    // The base ref predates the gate, so there is nothing for the baseline to grow against.
    return result.status === 0 ? JSON.parse(result.stdout) : null;
}

/** Prints the problems, a grown baseline and the summary line; returns the exit code. */
export function reportShrinkOnly({ gate, problems, grown, baseRef, base, baseline, remedy, counts }) {
    for (const problem of problems) console.error(`${gate.replace('_', ' ')} ${problem}`);
    if (grown.length) {
        console.error(`BASELINE GREW against ${baseRef}: ${grown.join(', ')}`);
        console.error(`${baseline} may only shrink; ${remedy}`);
    }
    const failed = problems.length > 0 || grown.length > 0;
    console.log(`${gate} ${failed ? 'FAIL' : 'OK'} ${counts} base=${baseRef}${base ? '' : ' (no baseline on base)'}`);
    return failed ? 1 : 0;
}
