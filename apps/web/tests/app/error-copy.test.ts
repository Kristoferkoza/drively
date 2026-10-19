import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { CONTACT_ADMIN_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';

// Literal paths relative to the runner's cwd (`apps/web`).
const ERROR_SCREENS = ['src/app/error.tsx', 'src/components/RouteError.tsx'];

describe('error copy', () => {
    it("is the owner's sentences, with no server and no administrator", () => {
        assert.equal(
            UNEXPECTED_SERVER_ERROR,
            'Coś poszło nie tak po naszej stronie. Spróbuj ponownie za chwilę.',
        );
        assert.equal(
            CONTACT_ADMIN_MESSAGE,
            'Jeśli to się powtarza, napisz do nas.',
        );
    });

    it('names the digest one way on every error screen', () => {
        for (const screen of ERROR_SCREENS) {
            const source = readFileSync(screen, 'utf8');
            assert.match(source, /Numer błędu:/, screen);
            assert.doesNotMatch(
                source,
                /Ups|Identyfikator błędu|Digest błędu/,
                screen,
            );
        }
    });
});
