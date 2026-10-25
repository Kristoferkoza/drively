import fs from 'node:fs';
import path from 'node:path';

import { ApiError, AuthError, NetworkError } from './client';
import {
    apiErrorCodes,
    apiErrorMessages,
    describeWait,
    refusalText,
    tooManyRequestsMessage,
} from './errorBody';
import { apiErrorMessage } from './errorMessage';

const FALLBACK = 'Nie udało się zapisać zmiany. Spróbuj ponownie.';

describe('apiErrorMessages', () => {
    it('reads the bare list DRF sends from a raised ValidationError', () => {
        expect(
            apiErrorMessages(['Można zakończyć tylko zaplanowaną lekcję.']),
        ).toEqual(['Można zakończyć tylko zaplanowaną lekcję.']);
    });

    it('reads detail first, then fields, then nonFieldErrors, as the web does', () => {
        expect(apiErrorMessages({ detail: 'Brak dostępu.' })).toEqual([
            'Brak dostępu.',
        ]);
        expect(
            apiErrorMessages({
                fields: { name: ['To pole jest wymagane.'] },
                nonFieldErrors: ['Nie teraz.'],
            }),
        ).toEqual(['To pole jest wymagane.']);
        expect(apiErrorMessages({ nonFieldErrors: ['Nie teraz.'] })).toEqual([
            'Nie teraz.',
        ]);
        expect(apiErrorMessages({ name: ['To pole jest wymagane.'] })).toEqual([
            'To pole jest wymagane.',
        ]);
    });

    it('reads the sentence of a booking conflict, not the field it is about', () => {
        // `field` sits before `message` in the conflict entry, so the
        // learner used to be told "enrollmentUuid".
        expect(
            apiErrorMessages({
                conflicts: [
                    {
                        field: 'enrollmentUuid',
                        message:
                            'Kursant ma już zaplanowaną jazdę 20.09, 10:00-11:30 z instruktorem Jan Kowalski.',
                    },
                ],
            }),
        ).toEqual([
            'Kursant ma już zaplanowaną jazdę 20.09, 10:00-11:30 z instruktorem Jan Kowalski.',
        ]);
    });

    it('never shows a code, even when the body starts with it', () => {
        const body = {
            codes: { startsAt: ['outside_instructor_availability'] },
            startsAt: ['Instruktor nie pracuje w tych godzinach.'],
        };

        expect(apiErrorMessages(body)).toEqual([
            'Instruktor nie pracuje w tych godzinach.',
        ]);
        expect(apiErrorCodes(body)).toEqual([
            'outside_instructor_availability',
        ]);
    });

    it('keeps every sentence of a field map, so they can be joined', () => {
        expect(
            refusalText({
                status: 400,
                message: 'Błąd żądania.',
                data: {
                    startsAt: ['Termin minął.'],
                    endsAt: ['Koniec przed początkiem.'],
                },
            }),
        ).toBe('Termin minął. Koniec przed początkiem.');
    });

    it('reads a list field whose failing items are keyed by index', () => {
        expect(
            apiErrorMessages({
                answers: {
                    '0': { selectedAnswer: ['Wybierz odpowiedź.'] },
                    '2': { questionId: ['Nieznane pytanie.'] },
                },
                codes: {
                    answers: { '0': { selectedAnswer: ['invalid_choice'] } },
                },
            }),
        ).toEqual(['Wybierz odpowiedź.', 'Nieznane pytanie.']);
    });

    it('has nothing to say about an empty body', () => {
        expect(apiErrorMessages({})).toEqual([]);
        expect(apiErrorMessages(null)).toEqual([]);
        expect(
            refusalText({ status: 400, message: 'Błąd.', data: {} }),
        ).toBeNull();
    });
});

describe('rate limit', () => {
    it('says in Polish how long to wait, rounded up', () => {
        expect(tooManyRequestsMessage('45')).toBe(
            'Za dużo zapytań w krótkim czasie. Spróbuj ponownie za 45 sekund.',
        );
        expect(tooManyRequestsMessage('61')).toBe(
            'Za dużo zapytań w krótkim czasie. Spróbuj ponownie za 2 minuty.',
        );
        expect(tooManyRequestsMessage(null)).toBe(
            'Za dużo zapytań w krótkim czasie. Spróbuj ponownie za chwilę.',
        );
        expect(describeWait(3600)).toBe('Spróbuj ponownie za 1 godzinę.');
    });

    it("shows the limit's own sentence instead of DRF's throttle text", () => {
        const error = new ApiError(429, tooManyRequestsMessage('120'), {
            detail: 'Request was throttled. Expected available in 120 seconds.',
        });

        expect(refusalText(error)).toBe(
            'Za dużo zapytań w krótkim czasie. Spróbuj ponownie za 2 minuty.',
        );
        expect(apiErrorMessage(error, { fallback: FALLBACK })).toBe(
            'Za dużo zapytań w krótkim czasie. Spróbuj ponownie za 2 minuty.',
        );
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

    it("gives the screen's sentence when the refusal has none of its own", () => {
        // A 502 page or an empty 500: the client's generic line used to win here.
        expect(
            apiErrorMessage(
                new ApiError(502, 'Nie udało się. Spróbuj ponownie za chwilę.'),
                { fallback: FALLBACK },
            ),
        ).toBe(FALLBACK);
    });

    it('keeps what the client itself knows: no connection, an expired login', () => {
        expect(
            apiErrorMessage(new NetworkError(), { fallback: FALLBACK }),
        ).toBe(new NetworkError().message);
        expect(apiErrorMessage(new AuthError(), { fallback: FALLBACK })).toBe(
            'Logowanie wygasło. Zaloguj się ponownie.',
        );
    });

    it('falls back to the caller sentence for something it has never seen', () => {
        expect(apiErrorMessage(new Error('boom'), { fallback: FALLBACK })).toBe(
            FALLBACK,
        );
    });
});

// The type forces every call site to name its own fallback, so the only way back
// to one sentence about closing a lesson is copying it between screens.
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
                    message: match[1] ?? '',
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
