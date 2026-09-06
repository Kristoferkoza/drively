import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

/**
 * Copy a user reads is Polish, including the copy only a screen reader reads.
 *
 * The sibling of `apps/web/tests/ui-copy-language.test.ts`, for the names this
 * app writes into `accessibilityLabel` and `accessibilityHint` (QA-23). The
 * web guard could not reach them: it reads `aria-label`, and this app had no
 * test of the shape that reads source files. The word list and the reading
 * are the web guard's, kept in step by hand; the third sibling, for the copy
 * the backend produces, is `apps/backend/tests/test_copy_language.py`, which
 * reads whole sentences with a longer list.
 *
 * Both source roots are read: `app/`, where the Expo Router screens live and
 * most labels are written, and `src/`. Only positions a person can perceive
 * are read: the accessibility attributes, plus the `title`, `placeholder` and
 * `alt` props that carry visible copy, and `title:` as an object key, which is
 * how a screen header is named in `options={{ title: '...' }}`. A braced
 * value counts too, with `${...}` replaced by a space and the words around it
 * judged; a value that is a bare identifier or a ternary is out of reach, and
 * stays that way. Test files, mocks and declarations are skipped: a fixture
 * is not a screen.
 */
const QUOTED = /"([^"\n]+)"|'([^'\n]+)'|`([^`]+)`/.source;
const COPY_ATTRIBUTE = new RegExp(
    String.raw`\b(?:accessibilityLabel|accessibilityHint|alt|title|placeholder)(?:=(?:${QUOTED}|\{\s*(?:${QUOTED})\s*\})|\s*:\s*(?:${QUOTED}))`,
    'g',
);

// Function words carry most of it, but an accessible name is often two words
// with none of them ("Save changes", "Close dialog"), so the common verbs and
// calendar nouns are here too.
const ENGLISH =
    /\b(the|and|of|for|with|from|your|you|this|that|are|not|next|previous|choose|go|week|month|day|year|preview|selected|today|close|open|save|cancel|delete|search|loading|error|page|zoom|in|out|controls|expand|collapse|show|hide|toggle|edit|add|remove|view|back)\b/i;

// `to` is missing on purpose: it is a Polish word and an English one, and it
// let "Go to the Next Month" pass as Polish on web.
const LOOKS_POLISH =
    /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]|\b(i|w|z|na|do|jest|nie|się|lub|albo|oraz|dla|od|po|przez|tylko|bez|brak|ten|ta|jak|masz|Twoj\w*)\b/i;

const APP_ROOT = path.resolve(__dirname, '..');
const SOURCE_ROOTS = ['app', 'src'].map((dir) => path.join(APP_ROOT, dir));

// A trailing `//` comment goes too: `alt="Zoom controls"` quoted in one is
// not on any screen. A `//` inside a string has no whitespace before it.
const stripComments = (source: string): string =>
    source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

const isSourceFile = (name: string): boolean =>
    /\.tsx?$/.test(name) && !/\.(test|spec)\.tsx?$|\.d\.ts$/.test(name);

const sourceFiles = (): string[] =>
    SOURCE_ROOTS.flatMap((root) =>
        readdirSync(root, { recursive: true, withFileTypes: true })
            .filter(
                (entry) =>
                    entry.isFile() &&
                    isSourceFile(entry.name) &&
                    !entry.parentPath.includes('__mocks__'),
            )
            .map((entry) => path.join(entry.parentPath, entry.name)),
    );

/**
 * ponytail: a word list, not a language detector. It answers "does this read
 * as an English sentence" well enough for accessible names, which are short
 * and formulaic, and it stays quiet on the single English words the product
 * legitimately uses (PDF, SMS, WORD, PKK), because one word is not a sentence.
 */
const readsAsEnglish = (text: string): boolean =>
    text.includes(' ') && ENGLISH.test(text) && !LOOKS_POLISH.test(text);

const englishCopyIn = (source: string): string[] =>
    [...stripComments(source).matchAll(COPY_ATTRIBUTE)]
        .map(([, ...values]) => values.find((value) => value !== undefined))
        .filter((value): value is string => value !== undefined)
        .map((value) => value.replace(/\$\{[^}]*\}/g, ' ').trim())
        .filter(readsAsEnglish);

const findEnglishCopy = (file: string): string[] =>
    englishCopyIn(readFileSync(file, 'utf8')).map(
        (value) => `${path.relative(APP_ROOT, file)}: ${value.slice(0, 80)}`,
    );

describe('user-facing copy', () => {
    it('never puts an English accessibility label in front of a Polish screen', () => {
        expect(sourceFiles().flatMap(findEnglishCopy)).toEqual([]);
    });

    it('reads the router screens under app/ as well as src/', () => {
        const roots = new Set(
            sourceFiles().map(
                (file) => path.relative(APP_ROOT, file).split(path.sep)[0],
            ),
        );

        expect([...roots].sort()).toEqual(['app', 'src']);
    });

    it('reads a label built from a template literal and a title written as an object key', () => {
        const source = [
            '<Pressable accessibilityLabel={`Go to the Next Month: ${label}`} />',
            "<Image alt={'Zoom controls'} />",
            '<TextInput placeholder="Search for a school" />',
            "<Stack.Screen options={{ title: 'Edit the lesson' }} />",
            '<Pressable accessibilityLabel={`Następny miesiąc: ${label}`} />',
            '<Pressable accessibilityLabel={label} /> // was accessibilityLabel="Close the dialog"',
        ].join('\n');

        expect(englishCopyIn(source)).toEqual([
            'Go to the Next Month:',
            'Zoom controls',
            'Search for a school',
            'Edit the lesson',
        ]);
    });

    it('names an English sentence and leaves a Polish one alone', () => {
        expect(readsAsEnglish('Go to the Next Month')).toBe(true);
        expect(readsAsEnglish('Close the dialog')).toBe(true);
        expect(readsAsEnglish('Następny miesiąc')).toBe(false);
        // Polish without a single diacritic still has to survive.
        expect(readsAsEnglish('Konto na ten sam adres')).toBe(false);
        // One borrowed word is not an English sentence.
        expect(readsAsEnglish('PDF')).toBe(false);
    });
});
