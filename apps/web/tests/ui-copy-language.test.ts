import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import { polishCalendarLabels } from '@/components/ui/calendar-labels';

/**
 * Copy a user reads is Polish, including the copy only a screen reader reads.
 *
 * The sibling guard in `ui-copy-jargon.test.ts` catches an English word inside
 * a Polish sentence. This one catches the other shape: a string that is
 * English end to end, which is what an untranslated accessible name looks
 * like. Both were real. "Go to the Next Month" came out of react-day-picker's
 * defaults and sat on the calendar's arrows on every screen with a date field.
 *
 * Only positions a person can perceive are read: the accessible-name
 * attributes. Visible sentences are the jargon guard's half, and reading them
 * here would mean reading every quoted string in the app, which is mostly
 * class lists, route segments and identifiers, all of them legitimately
 * English.
 *
 * This app only. `apps/mobile` writes its names into `accessibilityLabel`,
 * guarded by `apps/mobile/src/uiCopyLanguage.test.ts`; the copy the backend
 * produces is guarded by `apps/backend/tests/test_copy_language.py` (QA-23).
 * The mobile guard uses this word list, kept in step by hand; the backend
 * reads whole sentences with a longer one.
 */
/**
 * A braced value counts too, and it has to. Most accessible names in this app
 * are built from a template literal, so a guard that only reads `attr="..."`
 * would watch the minority and call the job done.
 *
 * What a name interpolates is out of reach here, the same way it is in the
 * jargon guard: `${...}` is replaced by a space and the words around it are
 * what gets judged. A value that is a bare identifier or a ternary is out of
 * reach entirely, and stays that way.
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
 * ponytail: a word list, not a language detector. It answers "does this read
 * as an English sentence" well enough for accessible names, which are short
 * and formulaic, and it stays quiet on the single English words the product
 * legitimately uses (PDF, SMS, WORD, PKK), because one word is not a sentence.
 */
const readsAsEnglish = (text: string): boolean =>
    text.includes(' ') && ENGLISH.test(text) && !LOOKS_POLISH.test(text);

const findEnglishCopy = (file: string): string[] => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- The path comes from `sourceFiles` above, not from input.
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
});
