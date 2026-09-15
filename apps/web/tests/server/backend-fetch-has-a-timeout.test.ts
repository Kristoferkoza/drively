import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * Every request this server sends gives up after a bound.
 *
 * A `fetch` without a signal holds a panel render or a form action for as long
 * as the backend does not answer, which is until gunicorn kills its worker a
 * minute later. With `AbortSignal.timeout` the read reaches the route error
 * boundary and the mutation its generic form error instead. The call compiles
 * and passes review either way, so the shape is asserted from the source.
 *
 * Paths literal against the runner cwd (`apps/web`).
 */

const SERVER_ROOT = path.join(process.cwd(), 'src', 'server');

/** The helpers that must carry the signal, so a scan that found nothing fails. */
const GUARDED = ['api.ts', 'backend-fetch.ts', 'public-api.ts'];

const withoutComments = (source: string): string =>
    source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

function sourceFiles(directory: string): string[] {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- SERVER_ROOT is this repository own tree, not input.
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) return sourceFiles(full);
        return /\.tsx?$/.test(entry.name) ? [full] : [];
    });
}

/** The argument list of every bare `fetch(` call, bracket-matched so nested calls stay inside it. */
function fetchCalls(source: string): string[] {
    const calls: string[] = [];
    const pattern = /(?<![\w.])fetch\(/g;
    for (
        let match = pattern.exec(source);
        match;
        match = pattern.exec(source)
    ) {
        const start = match.index + match[0].length - 1;
        let depth = 0;
        for (let index = start; index < source.length; index += 1) {
            if (source.charAt(index) === '(') depth += 1;
            if (source.charAt(index) === ')') depth -= 1;
            if (depth === 0) {
                calls.push(source.slice(start, index + 1));
                break;
            }
        }
    }
    return calls;
}

const callsByFile = sourceFiles(SERVER_ROOT).map((file) => ({
    file: path.relative(SERVER_ROOT, file),
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the path comes from the scan above, not from input.
    calls: fetchCalls(withoutComments(readFileSync(file, 'utf8'))),
}));

describe('requests from this server to the backend', () => {
    it('never call fetch without an abort signal', () => {
        const offenders = callsByFile.flatMap(({ file, calls }) =>
            calls
                .filter((call) => !/\bsignal\s*:/.test(call))
                .map((call) => `${file}: fetch${call.split('\n')[0]}`),
        );

        assert.deepEqual(
            offenders,
            [],
            'pass signal: AbortSignal.timeout(getBackendTimeoutMs()) from ./env',
        );
    });

    it('still finds the helpers it guards', () => {
        const withCalls = callsByFile
            .filter(({ calls }) => calls.length > 0)
            .map(({ file }) => file);

        for (const helper of GUARDED) {
            assert.ok(
                withCalls.includes(helper),
                `${helper} has no fetch call left to check`,
            );
        }
    });
});
