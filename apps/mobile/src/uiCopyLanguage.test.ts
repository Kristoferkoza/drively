import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

// The sibling of the web copy-language guard, for the names this app writes into
// `accessibilityLabel` and `accessibilityHint`, which the web guard cannot reach
// because it reads `aria-label`. Only positions a person can perceive.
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

// ponytail: a word list, not a language detector. It answers whether this reads
// as an English sentence well enough for accessible names, which are short and
// formulaic, and stays quiet on the single English words the product uses.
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

// The jargon list web and backend read too; it lives with the backend, whose container sees only its own tree.
const COPY_JARGON = JSON.parse(
    readFileSync(
        path.join(APP_ROOT, '..', 'backend', 'tests', 'copy_jargon.json'),
        'utf8',
    ),
) as { jargon: string; dash: string; flagged: string[]; allowed: string[] };
const JARGON = new RegExp(COPY_JARGON.jargon, 'i');
const SENTENCE_DASH = new RegExp(COPY_JARGON.dash, 'i');

const explainsTheSystem = (text: string): boolean =>
    text.includes(' ') &&
    LOOKS_POLISH.test(text) &&
    (JARGON.test(text) || SENTENCE_DASH.test(text));

// Every string and JSX text, not only the attributes above: jargon hides in a
// screen's sentence or an error message as often as in a label.
const jargonIn = (source: string, jsx: boolean): string[] => {
    const body = stripComments(source)
        .split('\n')
        .filter((line) => !/^\s*import\b|from '/.test(line))
        .join('\n');
    // An escaped backtick does not end a template literal.
    const quoted =
        body.match(/'[^'\n]{6,}'|"[^"\n]{6,}"|`(?:\\.|[^`\\]){6,}`/g) ?? [];
    // Only a .tsx file has JSX; in a .ts file `>...<` spans code around a generic.
    const jsxText = jsx
        ? (body.match(/>\s*[^<>{}]{6,}\s*</g) ?? []).map((raw) =>
              raw.replace(/\s+/g, ' '),
          )
        : [];
    return [...quoted, ...jsxText]
        .map((raw) =>
            raw
                .slice(1, -1)
                .replace(/\$\{[^}]*\}/g, ' ')
                .trim(),
        )
        .filter(explainsTheSystem);
};

const findJargon = (file: string): string[] =>
    jargonIn(readFileSync(file, 'utf8'), file.endsWith('.tsx')).map(
        (text) => `${path.relative(APP_ROOT, file)}: ${text.slice(0, 80)}`,
    );

describe('user-facing copy', () => {
    it('never puts an English accessibility label in front of a Polish screen', () => {
        expect(sourceFiles().flatMap(findEnglishCopy)).toEqual([]);
    });

    it('never explains the system to the person using it', () => {
        expect(sourceFiles().flatMap(findJargon)).toEqual([]);
    });

    it('knows the Polish forms of a word and the hyphen that splices a sentence', () => {
        expect(
            COPY_JARGON.flagged.filter((text) => !explainsTheSystem(text)),
        ).toEqual([]);
        expect(COPY_JARGON.allowed.filter(explainsTheSystem)).toEqual([]);
    });

    it('reads a JSX sentence that wraps and a template literal past an escaped backtick', () => {
        const source = [
            '<Text>',
            '    Nie udało się połączyć',
            '    z serwerem.',
            '</Text>',
            'const hint = `Użyj \\`kodu\\` z tokenu ${code}`;',
        ].join('\n');

        expect(jargonIn(source, true)).toEqual([
            'Użyj \\`kodu\\` z tokenu',
            'Nie udało się połączyć z serwerem.',
        ]);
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
