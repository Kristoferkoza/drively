import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * Developer vocabulary (backend, payload) in any inflected form and a spaced hyphen splicing two
 * clauses must not reach a user. A string is copy only when it has a space and looks Polish,
 * which tells a sentence from a property check like `'payload' in payload`.
 */
// One list for web, mobile and backend; it lives with the backend, whose container sees only its own tree.
const COPY_JARGON = JSON.parse(
    readFileSync('../backend/tests/copy_jargon.json', 'utf8'),
) as {
    jargon: string;
    dash: string;
    flagged: string[];
    allowed: string[];
};
// `placeholder` is deliberately absent: a Tailwind variant (`placeholder:text-muted-foreground`)
// long before it is a word in a sentence, and the class lists read as Polish to the check below.
// eslint-disable-next-line security/detect-non-literal-regexp -- the pattern is a file in this repository, not input
const JARGON = new RegExp(COPY_JARGON.jargon, 'i');
// eslint-disable-next-line security/detect-non-literal-regexp -- the pattern is a file in this repository, not input
const SENTENCE_DASH = new RegExp(COPY_JARGON.dash, 'i');
const LOOKS_POLISH =
    /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]|\b(i|w|z|na|do|jest|nie|się|lub|albo|oraz|Twoj\w*)\b/i;

// Versioned texts people consent to: a reworded sentence is a new version, so the precise term stays.
const LEGAL_DOCUMENTS = ['regulamin', 'polityka-prywatnosci'].map((page) =>
    path.join('src', 'app', '(landing)', page),
);

const explainsTheSystem = (text: string): boolean =>
    text.includes(' ') &&
    LOOKS_POLISH.test(text) &&
    (JARGON.test(text) || SENTENCE_DASH.test(text));

const stripComments = (source: string): string =>
    source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const sourceFiles = (directory: string): string[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) return sourceFiles(full);
        return /\.tsx?$/.test(entry.name) ? [full] : [];
    });

const findJargon = (file: string): string[] => {
    const source = readFileSync(file, 'utf8');

    // Imports go first, whole lines, so a module path never reads as a sentence; the rest is
    // searched as one string, because a JSX paragraph wraps across lines.
    const body = stripComments(source)
        .split('\n')
        .filter((line) => !/^\s*import\b|from '/.test(line))
        .join('\n');

    // An escaped backtick does not end a template literal, or the code after it reads as copy.
    const quoted =
        body.match(/'[^'\n]{6,}'|"[^"\n]{6,}"|`(?:\\.|[^`\\]){6,}`/g) ?? [];
    // Only a .tsx file has JSX; in a .ts file `>...<` spans code around a generic.
    const jsxText = file.endsWith('.tsx')
        ? (body.match(/>\s*[^<>{}]{6,}\s*</g) ?? []).map((raw) =>
              // JSX collapses the wrapping; the guard has to read what the user sees.
              raw.replace(/\s+/g, ' '),
          )
        : [];

    return (
        [...quoted, ...jsxText]
            .map((raw) => raw.slice(1, -1).trim())
            // What a template literal interpolates is code, not copy, so `${...}` becomes a space.
            .map((text) => text.replace(/\$\{[^}]*\}/g, ' '))
            .filter(explainsTheSystem)
            .map((text) => `${file}: ${text.slice(0, 80)}`)
    );
};

describe('user-facing copy', () => {
    it('never explains the system to the person using it', () => {
        const offenders = sourceFiles('src')
            .filter(
                (file) =>
                    !LEGAL_DOCUMENTS.some((dir) =>
                        file.startsWith(dir + path.sep),
                    ),
            )
            .flatMap(findJargon);

        assert.deepEqual(offenders, []);
    });

    it('knows the Polish forms of a word and the hyphen that splices a sentence', () => {
        assert.deepEqual(
            COPY_JARGON.flagged.filter((text) => !explainsTheSystem(text)),
            [],
        );
        assert.deepEqual(COPY_JARGON.allowed.filter(explainsTheSystem), []);
    });

    it('reads a sentence that wraps, not just the line it starts on', () => {
        // The guard used to split the file into lines first, so a paragraph of
        // JSX hid whatever it said past the first wrap. Three real sentences
        // sat in front of users behind that blind spot until it was closed.
        const wrapped = [
            '<p>',
            '    Kliknij przycisk, aby pobrać aktualny',
            '    oficjalny payload dokumentacji.',
            '</p>',
        ].join('\n');

        const found = (wrapped.match(/>\s*[^<>{}]{6,}\s*</g) ?? []).map((raw) =>
            raw.slice(1, -1).replace(/\s+/g, ' ').trim(),
        );

        const [sentence] = found;
        assert.equal(found.length, 1);
        assert.ok(sentence);
        assert.match(sentence, /payload/);
        assert.ok(LOOKS_POLISH.test(sentence) && JARGON.test(sentence));
        // The same sentence read one line at a time says nothing at all.
        assert.deepEqual(
            wrapped
                .split('\n')
                .flatMap((line) => line.match(/>\s*[^<>{}]{6,}\s*</g) ?? []),
            [],
        );
    });
});
