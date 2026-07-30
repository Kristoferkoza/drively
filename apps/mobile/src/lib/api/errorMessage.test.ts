import fs from 'node:fs';
import path from 'node:path';

import { ApiError } from './client';
import { apiErrorMessage, firstApiMessage } from './errorMessage';

const FALLBACK = 'Nie udało się zapisać zmiany. Spróbuj ponownie.';

describe('firstApiMessage', () => {
    it('reads the bare list DRF sends from a raised ValidationError', () => {
        expect(
            firstApiMessage(['Można zakończyć tylko zaplanowaną lekcję.']),
        ).toBe('Można zakończyć tylko zaplanowaną lekcję.');
    });

    it('reads a detail object and a field error alike', () => {
        expect(firstApiMessage({ detail: 'Brak dostępu.' })).toBe(
            'Brak dostępu.',
        );
        expect(firstApiMessage({ name: ['To pole jest wymagane.'] })).toBe(
            'To pole jest wymagane.',
        );
    });

    it('has nothing to say about an empty body', () => {
        expect(firstApiMessage({})).toBeNull();
        expect(firstApiMessage(null)).toBeNull();
    });
});

describe('apiErrorMessage', () => {
    it("prefers the backend's own sentence over the caller's fallback", () => {
        // This is the line that tells the instructor the office already closed
        // the lesson while this phone held a stale copy.
        const error = new ApiError(400, 'Błąd żądania.', [
            'Można zakończyć tylko zaplanowaną lekcję.',
        ]);

        expect(apiErrorMessage(error, { fallback: FALLBACK })).toBe(
            'Można zakończyć tylko zaplanowaną lekcję.',
        );
    });

    it('does not advise a retry on a refusal', () => {
        expect(
            apiErrorMessage(new ApiError(403, 'Brak uprawnień.'), {
                fallback: FALLBACK,
            }),
        ).not.toMatch(/Spróbuj/);
    });

    it('lets the caller say what to do instead of retrying', () => {
        expect(
            apiErrorMessage(new ApiError(403, 'Brak uprawnień.'), {
                fallback: FALLBACK,
                forbidden: 'Poproś szkołę o rozliczenie jazdy z panelu.',
            }),
        ).toBe('Poproś szkołę o rozliczenie jazdy z panelu.');
    });

    it('falls back to the caller sentence for something it has never seen', () => {
        expect(apiErrorMessage(new Error('boom'), { fallback: FALLBACK })).toBe(
            FALLBACK,
        );
    });
});

// L26-HYG-13: the regression this file exists to prevent was one hardcoded
// sentence about closing a lesson, reused by ten screens that close no lesson.
// The type now forces every call site to name its own fallback, so the only way
// back is copying a sentence between screens - which is what this checks.
describe('call sites', () => {
    const ROOT = path.join(__dirname, '..', '..', '..');

    const sourceFiles = (dir: string): string[] =>
        fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) return sourceFiles(full);
            return /\.tsx?$/.test(entry.name) &&
                !/\.test\.tsx?$/.test(entry.name)
                ? [full]
                : [];
        });

    const fallbacks = ['app', 'src']
        .flatMap((dir) => sourceFiles(path.join(ROOT, dir)))
        .flatMap((file) => {
            const text = fs.readFileSync(file, 'utf8');
            return [...text.matchAll(/fallback:\s*'([^']+)'/g)].map(
                (match) => ({
                    file: path.relative(ROOT, file).replace(/\\/g, '/'),
                    message: match[1],
                }),
            );
        });

    it('found the call sites at all', () => {
        // A rename that silently empties this list would make every assertion
        // below pass without checking anything.
        expect(fallbacks.length).toBeGreaterThanOrEqual(10);
    });

    it('gives every screen its own sentence', () => {
        const seen = new Map<string, string>();
        const duplicates = fallbacks.filter(({ file, message }) => {
            const first = seen.get(message);
            if (first === undefined) {
                seen.set(message, file);
                return false;
            }
            return first !== file;
        });

        expect(duplicates).toEqual([]);
    });

    it('mentions closing a lesson only where a lesson is closed', () => {
        const aboutClosingALesson = fallbacks
            .filter(({ message }) => /zamknąć jazd/i.test(message))
            .map(({ file }) => file);

        expect(aboutClosingALesson).toEqual([
            'src/features/lessons/LessonCloseCard.tsx',
        ]);
    });
});
