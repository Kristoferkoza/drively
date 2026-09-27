import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * Every backend call goes through `api` or `backendFetch`, which forward the caller's
 * address: the backend rate-limits per address, and a bare `fetch(backendUrl(...))` would
 * hand it this server's address for everybody.
 */

const SOURCE_ROOT = path.join(process.cwd(), 'src');

/** The door itself, which is the one place the pattern belongs. */
const THE_DOOR = path.join('server', 'backend-fetch.ts');

function sourceFiles(directory: string): string[] {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- SOURCE_ROOT is this repository own tree, not input.
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) return sourceFiles(full);
        return /\.tsx?$/.test(entry.name) ? [full] : [];
    });
}

function buildsItsOwnBackendUrl(file: string): boolean {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the path comes from the scan above, not from input.
    return /fetch\(\s*backendUrl\(/.test(readFileSync(file, 'utf8'));
}

describe('the backend is reached through one door', () => {
    it('has no fetch that builds a backend URL for itself', () => {
        const offenders = sourceFiles(SOURCE_ROOT)
            .filter((file) => !file.endsWith(THE_DOOR))
            .filter(buildsItsOwnBackendUrl);

        assert.deepEqual(
            offenders.map((file) => path.relative(SOURCE_ROOT, file)),
            [],
            'these call the backend without forwarding the caller address; use backendFetch from @/server',
        );
    });
});
