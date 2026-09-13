import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * A refusal never travels as data.
 *
 * `query()` takes two lists of statuses it may absorb: `nullableStatuses` for
 * an expected missing row and `fallbackStatuses` for a list that may be empty.
 * Neither may hold 401. A session that has died is not a screen with nothing
 * on it, and rendering it as one tells the user their data is gone while the
 * one action that fixes it, signing in again, is never offered.
 */
const SRC = path.join(process.cwd(), 'src');

const OPTION_LISTS = ['nullableStatuses', 'fallbackStatuses'] as const;

const OPTION_LIST_PATTERN =
    /(nullableStatuses|fallbackStatuses):\s*\[[^\]]*\]/g;

const UNAUTHORIZED_IN_LIST = /\b401\b/;

const sourceFiles = (dir: string): string[] =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the directory is a constant under the app's own src
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);

        if (entry.isDirectory()) return sourceFiles(full);

        return /\.tsx?$/.test(entry.name) ? [full] : [];
    });

const readFile = (file: string): string =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the path comes from the recursive walk above
    readFileSync(file, 'utf8');

const offenders = (option: string): string[] =>
    sourceFiles(SRC)
        .filter((file) =>
            (readFile(file).match(OPTION_LIST_PATTERN) ?? []).some(
                (list) =>
                    list.startsWith(option) && UNAUTHORIZED_IN_LIST.test(list),
            ),
        )
        .map((file) => path.relative(SRC, file));

describe('read refusal options', () => {
    // The scan has to find the lists at all, or every assertion below passes on
    // a pattern that matches nothing.
    it('finds the option lists, so a silent zero cannot pass this file', () => {
        const lists = sourceFiles(SRC).flatMap(
            (file) => readFile(file).match(OPTION_LIST_PATTERN) ?? [],
        );

        assert.ok(lists.length > 20, `found only ${lists.length} option lists`);
    });

    for (const option of OPTION_LISTS) {
        it(`never absorbs 401 through ${option}`, () => {
            assert.deepEqual(offenders(option), []);
        });
    }
});
