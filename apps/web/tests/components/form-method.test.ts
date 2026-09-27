import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * A form that submits through JavaScript still declares `method="post"`: without the
 * handler (no JavaScript, an Enter before hydration) the browser sends GET, and every
 * field, a password included, lands in the URL. Server-action forms are POST already.
 */
const sourceFiles = (directory: string): string[] =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Walks `src`, a repo-local tree, never a user-supplied path.
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) return sourceFiles(full);
        return entry.name.endsWith('.tsx') ? [full] : [];
    });

/**
 * The end of the JSX opening tag that starts at `start`.
 *
 * Brace aware, because an attribute value holds `>` often enough:
 * `onSubmit={() => submit()}` would end the tag three characters early.
 */
const openingTagEnd = (source: string, start: number): number => {
    let depth = 0;

    for (let index = start; index < source.length; index += 1) {
        const character = source.charAt(index);
        if (character === '{') depth += 1;
        else if (character === '}') depth -= 1;
        else if (character === '>' && depth === 0) return index;
    }

    return -1;
};

const formTags = (source: string): string[] => {
    const tags: string[] = [];

    for (
        let index = source.indexOf('<form');
        index !== -1;
        index = source.indexOf('<form', index + 1)
    ) {
        // `<formsomething` is a different element entirely.
        if (/[A-Za-z0-9_]/.test(source.charAt(index + 5))) continue;

        const end = openingTagEnd(source, index);
        if (end === -1) continue;

        tags.push(source.slice(index, end));
    }

    return tags;
};

describe('every form that submits through JavaScript', () => {
    it('declares method="post", so the browser fallback cannot be a GET', () => {
        const offenders = sourceFiles('src').flatMap((file) => {
            // eslint-disable-next-line security/detect-non-literal-fs-filename -- The path comes from `sourceFiles` above, not from input.
            const source = readFileSync(file, 'utf8');

            return formTags(source)
                .filter((tag) => tag.includes('onSubmit'))
                .filter((tag) => !/\bmethod=/.test(tag))
                .map(() => file);
        });

        assert.deepEqual(offenders, []);
    });

    it('finds the forms it is meant to find', () => {
        // A guard that silently matches nothing passes forever. The codebase has
        // dozens of these; if this drops to zero the detection broke, not the
        // problem.
        const checked = sourceFiles('src')
            // eslint-disable-next-line security/detect-non-literal-fs-filename -- The path comes from `sourceFiles` above, not from input.
            .flatMap((file) => formTags(readFileSync(file, 'utf8')))
            .filter((tag) => tag.includes('onSubmit'));

        assert.ok(
            checked.length > 20,
            `only ${checked.length} onSubmit forms found, detection is probably broken`,
        );
    });
});
