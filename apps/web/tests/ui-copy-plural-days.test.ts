import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * A day counter always goes through `formatDaysPl`.
 *
 * Polish needs "1 dzień" and "2 dni", and four separate places had written the
 * plural by hand, so every school with a single overdue day read "1 dni". The
 * helper existed the whole time; nothing pointed at it.
 *
 * Only the day noun is guarded. Every other counter needs three forms chosen by
 * hand, and a scan for those produces more argument than signal: "z 3 dni" and
 * "5 z 10 usług" are correct exactly as written, because a preposition that
 * governs the genitive freezes the noun. This test carries the same exception
 * for the same reason, looking back three words for such a preposition, which is
 * as far as one can sit from the number it governs in this codebase.
 */
const GENITIVE_GOVERNING = new Set([
    'z',
    'ze',
    'od',
    'do',
    'dla',
    'bez',
    'podstawie',
    'ciągu',
    'ostatnich',
    'kolejnych',
    'najbliższych',
    'spośród',
    'wśród',
    'oprócz',
    'około',
    'ponad',
    'powyżej',
    'poniżej',
    'blisko',
    'przeszło',
]);

const LOOKBACK_WORDS = 3;

const stripComments = (source: string): string =>
    source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const sourceFiles = (directory: string): string[] =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Walks `src`, a repo-local tree, never a user-supplied path.
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) return sourceFiles(full);
        return /\.tsx?$/.test(entry.name) ? [full] : [];
    });

const findHandWrittenDays = (file: string): string[] => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- The path comes from `sourceFiles` above, not from input.
    const source = readFileSync(file, 'utf8');

    /*
     * Whitespace is collapsed before matching, because JSX wraps and the
     * preposition regularly sits on the line above the number it governs:
     * "z ostatnich{' '}" then "{fleet.windowDays} dni". A line-by-line scan
     * reports that correct sentence as a defect.
     */
    const text = stripComments(source).replace(/\s+/g, ' ');
    const offenders: string[] = [];

    for (const match of text.matchAll(/\$?\{([^{}]{1,60}?)\} dni\b/g)) {
        const previousWords = (
            text.slice(0, match.index).match(/[A-Za-ząćęłńóśźż]+/g) ?? []
        ).slice(-LOOKBACK_WORDS);

        if (
            previousWords.some((word) =>
                GENITIVE_GOVERNING.has(word.toLowerCase()),
            )
        ) {
            continue;
        }

        offenders.push(
            `${file}: ${text.slice(Math.max(0, match.index - 30), match.index + match[0].length)}`,
        );
    }

    return offenders;
};

describe('day counters', () => {
    it('never hardcode the plural noun', () => {
        const offenders = sourceFiles('src').flatMap(findHandWrittenDays);

        assert.deepEqual(offenders, []);
    });
});
