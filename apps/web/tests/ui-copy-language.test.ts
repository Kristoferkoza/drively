import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import {
    labelDayButtonWithMark,
    polishCalendarLabels,
} from '@/components/ui/calendar-labels';

/**
 * Copy a user perceives is Polish, accessible names included: this catches a string that is
 * English end to end, the jargon guard an English word in a Polish sentence. Mobile and the
 * backend have their own guards; the mobile one mirrors this word list by hand.
 */
/**
 * A braced value counts too, since most accessible names are template literals; `${...}`
 * becomes a space, and a bare identifier or a ternary stays out of reach.
 */
const COPY_ATTRIBUTE =
    /\b(?:aria-label|aria-description|alt|title|placeholder)=(?:"([^"\n]+)"|'([^'\n]+)'|\{\s*`([^`]+)`\s*\}|\{\s*'([^'\n]+)'\s*\}|\{\s*"([^"\n]+)"\s*\})/g;

// Function words carry most of it, but an accessible name is often two words
// with none of them ("Save changes", "Close dialog"), so the common verbs and
// calendar nouns are here too.
const ENGLISH =
    /\b(the|and|of|for|with|from|your|you|this|that|are|not|next|previous|choose|go|week|month|day|year|preview|selected|today|close|open|save|cancel|delete|search|loading|error|page|zoom|in|out|controls|expand|collapse|show|hide|toggle|edit|add|remove|view|back)\b/i;

// `to` is missing on purpose: it is a Polish word and an English one, and it
// let "Go to the Next Month" pass as Polish.
const LOOKS_POLISH =
    /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]|\b(i|w|z|na|do|jest|nie|się|lub|albo|oraz|dla|od|po|przez|tylko|bez|brak|ten|ta|jak|masz|Twoj\w*)\b/i;

const stripComments = (source: string): string =>
    source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const sourceFiles = (): string[] =>
    readdirSync('src', { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
        .map((entry) =>
            path.join(entry.parentPath, entry.name).split(path.sep).join('/'),
        );

/**
 * ponytail: a word list, not a language detector; enough for short accessible names, and
 * quiet on single English words the product uses (PDF, SMS, WORD, PKK).
 */
const readsAsEnglish = (text: string): boolean =>
    text.includes(' ') && ENGLISH.test(text) && !LOOKS_POLISH.test(text);

const findEnglishCopy = (file: string): string[] => {
    const body = stripComments(readFileSync(file, 'utf8'));

    return [...body.matchAll(COPY_ATTRIBUTE)]
        .map(([, ...values]) => values.find((value) => value !== undefined))
        .filter((value) => value !== undefined)
        .map((value) => value.replace(/\$\{[^}]*\}/g, ' ').trim())
        .filter(readsAsEnglish)
        .map((value) => `${file}: ${value.slice(0, 80)}`);
};

describe('user-facing copy', () => {
    it('never puts an English accessible name in front of a Polish screen', () => {
        assert.deepEqual(sourceFiles().flatMap(findEnglishCopy), []);
    });

    it('reads a name built from a template literal, not just a quoted one', () => {
        // The guard read `attr="..."` only at first, and a template literal is
        // how most accessible names in this app are written, so it was
        // watching the minority.
        const source = [
            '<button aria-label={`Go to the Next Month: ${label}`} />',
            "<img alt={'Zoom controls'} />",
            '<button aria-label={`Następny miesiąc: ${label}`} />',
        ].join('\n');

        const found = [...source.matchAll(COPY_ATTRIBUTE)]
            .map(([, ...values]) => values.find((value) => value !== undefined))
            .map((value) => (value ?? '').replace(/\$\{[^}]*\}/g, ' ').trim())
            .filter(readsAsEnglish);

        assert.deepEqual(found, ['Go to the Next Month:', 'Zoom controls']);
    });

    it('names an English sentence and leaves a Polish one alone', () => {
        assert.equal(readsAsEnglish('Go to the Next Month'), true);
        assert.equal(readsAsEnglish('Choose the Year'), true);
        assert.equal(readsAsEnglish('Następny miesiąc'), false);
        // Polish without a single diacritic still has to survive.
        assert.equal(readsAsEnglish('Konto na ten sam adres'), false);
        // One borrowed word is not an English sentence.
        assert.equal(readsAsEnglish('PDF'), false);
    });

    it('reads the calendar day out in Polish, with today and selected', () => {
        const day = new Date(2026, 8, 4);
        // The library passes options and its own date helper; ours uses
        // neither, it formats through date-fns with the Polish locale.
        const label = polishCalendarLabels.labelDayButton?.(
            day,
            { today: true, selected: true },
            undefined,
            undefined,
        );

        assert.equal(label, 'Dzisiaj, piątek, 4 września 2026, wybrany');
    });

    it('reads out what the dot on a marked day means, and nothing on the rest', () => {
        const label = labelDayButtonWithMark('są wolne terminy');
        const day = new Date(2026, 8, 4);

        assert.equal(
            label(day, { marked: true }, undefined, undefined),
            'piątek, 4 września 2026, są wolne terminy',
        );
        assert.equal(
            label(day, { marked: false }, undefined, undefined),
            'piątek, 4 września 2026',
        );
    });
});
