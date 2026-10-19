import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { getLessonErrorState } from '@/app/(dashboard)/szkoly/[slug]/lekcje/lib/lesson-action-errors';

describe('getLessonErrorState', () => {
    it('recognizes the structured outside-availability rejection (QA-WEB-001)', async () => {
        const response = new Response(
            JSON.stringify({
                availability: ['Termin jest poza dostępnością instruktora.'],
                codes: { availability: ['outside_instructor_availability'] },
            }),
            { status: 400 },
        );

        const state = await getLessonErrorState(response, 'Nie udało się.');

        assert.equal(state.needsAvailability, true);
        // The confirmation step's own sentence, not the field message.
        assert.equal(
            state.message,
            'Termin jest poza dostępnością instruktora.',
        );
    });

    it('falls back to the generic parser for every other error shape', async () => {
        const response = new Response(
            JSON.stringify([
                'Godzina zakończenia musi być późniejsza niż rozpoczęcia.',
            ]),
            { status: 400 },
        );

        const state = await getLessonErrorState(response, 'Nie udało się.');

        assert.equal(state.needsAvailability, undefined);
        assert.equal(
            state.message,
            'Godzina zakończenia musi być późniejsza niż rozpoczęcia.',
        );
    });
});

describe('lesson actions', () => {
    it('pass the backend refusal of a completion through instead of the fallback', async () => {
        const response = new Response(
            JSON.stringify({
                nonFieldErrors: [
                    'Można zakończyć tylko lekcję, która się już zaczęła.',
                ],
                codes: { nonFieldErrors: ['lesson_not_started'] },
            }),
            { status: 400 },
        );

        const state = await getLessonErrorState(
            response,
            'Nie udało się oznaczyć lekcji jako zakończonej.',
        );

        assert.equal(
            state.message,
            'Można zakończyć tylko lekcję, która się już zaczęła.',
        );
    });

    it('read every refusal through getLessonErrorState', () => {
        const source = readFileSync(
            'src/app/(dashboard)/szkoly/[slug]/lekcje/lib/actions/lesson.ts',
            'utf8',
        );
        // `errorMessage` marks each mutation; one without the mapping shows only
        // that fallback, never why the backend refused.
        const mutations = source.match(/errorMessage:/g) ?? [];
        const mapped = source.match(/getLessonErrorState\(/g) ?? [];

        assert.ok(mutations.length > 0);
        assert.equal(mapped.length, mutations.length);
    });
});
