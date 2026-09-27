import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * A day counter always goes through `formatDaysPl` ("1 dzień", "2 dni"). Only the day noun
 * is guarded, and a governing preposition up to three words back freezes the genitive,
 * so "z 3 dni" stays correct.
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

/*
 * Whitespace is collapsed before matching, because JSX wraps a sentence across lines:
 * "z ostatnich{' '}" then "{fleet.windowDays} dni".
 */
const collapsedSource = (file: string): string =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- The path comes from `sourceFiles` above, not from input.
    stripComments(readFileSync(file, 'utf8')).replace(/\s+/g, ' ');

const findHandWrittenDays = (file: string): string[] => {
    const text = collapsedSource(file);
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

/**
 * An hour count is spelled "godz." everywhere, never "h"; a unit test cannot see a call
 * site that skips the formatter, so this reads the source, with or without the space.
 */
const findHandWrittenHours = (file: string): string[] => {
    const text = collapsedSource(file);

    return [
        ...text.matchAll(/\$?\{[^{}]{1,60}?\} ?h(?![a-zA-Ząćęłńóśźż])/g),
    ].map((match) => `${file}: ${match[0]}`);
};

/**
 * PKK and WORD stay uppercase: "Pkk" reads as a word and "Word" as the text editor.
 * Identifiers are not copy, so only quoted strings are read.
 */
const findMisspelledAbbreviations = (file: string): string[] => {
    const text = collapsedSource(file);

    return [
        ...text.matchAll(
            /['"`][^'"`]{0,120}?\b(Pkk|Word)\b[^'"`]{0,60}?['"`]/g,
        ),
    ].map((match) => `${file}: ${match[0]}`);
};

describe('value spelling', () => {
    it('never writes the hour unit next to an interpolated value', () => {
        const offenders = sourceFiles('src').flatMap(findHandWrittenHours);

        assert.deepEqual(offenders, []);
    });

    it('keeps WORD and PKK uppercase in copy', () => {
        const offenders = sourceFiles('src').flatMap(
            findMisspelledAbbreviations,
        );

        assert.deepEqual(offenders, []);
    });
});
