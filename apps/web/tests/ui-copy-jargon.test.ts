import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * Developer vocabulary (backend, payload) must not reach a user. A string counts as copy
 * only when it contains a space and looks Polish, which tells a sentence from a property
 * check like `'payload' in payload`.
 */
// `placeholder` is deliberately absent: it is a Tailwind variant
// (`placeholder:text-muted-foreground`) long before it is a word in a sentence,
// and the class lists read as Polish to the check below.
const JARGON =
    /\b(backend|frontend|payload|endpoint|API|serwer|cache|token|deploy|dashboard\w*|mock\w*|preview)\b/i;
const LOOKS_POLISH =
    /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]|\b(i|w|z|na|do|jest|nie|się|lub|albo|oraz|Twoj\w*)\b/i;

const stripComments = (source: string): string =>
    source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const sourceFiles = (directory: string): string[] =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Walks `src`, a repo-local tree, never a user-supplied path.
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) return sourceFiles(full);
        return /\.tsx?$/.test(entry.name) ? [full] : [];
    });

const findJargon = (file: string): string[] => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- The path comes from `sourceFiles` above, not from input.
    const source = readFileSync(file, 'utf8');

    // Imports go first, whole lines, so a module path never reads as a sentence; the rest is
    // searched as one string, because a JSX paragraph wraps across lines.
    const body = stripComments(source)
        .split('\n')
        .filter((line) => !/^\s*import\b|from '/.test(line))
        .join('\n');

    const quoted = body.match(/'[^'\n]{6,}'|"[^"\n]{6,}"|`[^`]{6,}`/g) ?? [];
    const jsxText = (body.match(/>\s*[^<>{}]{6,}\s*</g) ?? []).map((raw) =>
        // JSX collapses the wrapping; the guard has to read what the user sees.
        raw.replace(/\s+/g, ' '),
    );

    return (
        [...quoted, ...jsxText]
            .map((raw) => raw.slice(1, -1).trim())
            // What a template literal interpolates is code, not copy, so `${...}` becomes a space.
            .map((text) => text.replace(/\$\{[^}]*\}/g, ' '))
            .filter(
                (text) =>
                    text.includes(' ') &&
                    LOOKS_POLISH.test(text) &&
                    JARGON.test(text),
            )
            .map((text) => `${file}: ${text.slice(0, 80)}`)
    );
};

describe('user-facing copy', () => {
    it('never explains the system to the person using it', () => {
        const offenders = sourceFiles('src').flatMap(findJargon);

        assert.deepEqual(offenders, []);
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

        assert.equal(found.length, 1);
        assert.match(found[0], /payload/);
        assert.ok(LOOKS_POLISH.test(found[0]) && JARGON.test(found[0]));
        // The same sentence read one line at a time says nothing at all.
        assert.deepEqual(
            wrapped
                .split('\n')
                .flatMap((line) => line.match(/>\s*[^<>{}]{6,}\s*</g) ?? []),
            [],
        );
    });
});
