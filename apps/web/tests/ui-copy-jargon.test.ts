import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * Developer vocabulary must not reach a user.
 *
 * "Backend zapisze Twoją odpowiedź jako postęp nauki" told a learner about our
 * deployment topology while they were trying to answer a question about road
 * signs. Five strings said backend or payload before this guard existed; the
 * words are invisible to a reviewer because they sit mid-sentence in copy that
 * otherwise reads fine.
 *
 * Telling copy from code is the whole trick: `'payload' in payload` is a
 * property check, while "Przygotuj bezpieczny payload..." is a sentence. A
 * string counts as copy only when it contains a space and looks Polish, which
 * over 1759 files produced no false positives.
 */
const JARGON =
    /\b(backend|frontend|payload|endpoint|API|serwer|cache|token|deploy)\b/i;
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
    const lines = stripComments(source).split('\n');

    return lines.flatMap((line) => {
        if (/^\s*import\b|from '/.test(line)) return [];

        const candidates = [
            ...(line.match(/'[^']{6,}'|"[^"]{6,}"|`[^`]{6,}`/g) ?? []),
            ...(line.match(/>\s*[^<>{}]{6,}\s*</g) ?? []),
        ];

        return candidates
            .map((raw) => raw.slice(1, -1))
            .filter(
                (text) =>
                    text.includes(' ') &&
                    LOOKS_POLISH.test(text) &&
                    JARGON.test(text),
            )
            .map((text) => `${file}: ${text.trim().slice(0, 80)}`);
    });
};

describe('user-facing copy', () => {
    it('never explains the system to the person using it', () => {
        const offenders = sourceFiles('src').flatMap(findJargon);

        assert.deepEqual(offenders, []);
    });
});
