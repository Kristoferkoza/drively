import assert from 'node:assert/strict';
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
