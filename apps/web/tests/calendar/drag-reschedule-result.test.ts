import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { mapDragRescheduleResponse } from '../../src/app/(dashboard)/szkoly/[slug]/calendar/lib/drag-reschedule-result';

test('success maps to success', () => {
    assert.deepEqual(mapDragRescheduleResponse(true, {}), {
        status: 'success',
    });
});

test('availability error code maps to needs_availability', () => {
    assert.deepEqual(
        mapDragRescheduleResponse(false, {
            availability: ['Termin jest poza dostępnością instruktora.'],
            codes: { availability: ['outside_instructor_availability'] },
        }),
        { status: 'needs_availability' },
    );
});

test('other errors map to a message', () => {
    const result = mapDragRescheduleResponse(false, {
        detail: 'Termin koliduje z inną jazdą.',
    });
    assert.deepEqual(result, {
        status: 'error',
        message: 'Termin koliduje z inną jazdą.',
    });
});

test('a field-keyed refusal maps to its sentence', () => {
    const result = mapDragRescheduleResponse(false, {
        startsAt:
            'Po pierwszych 8 godzinach szkolenia praktycznego kursant może mieć najwyżej 3 godziny jazd dziennie.',
    });
    assert.deepEqual(result, {
        status: 'error',
        message:
            'Po pierwszych 8 godzinach szkolenia praktycznego kursant może mieć najwyżej 3 godziny jazd dziennie.',
    });
});

test('a non-field refusal maps to its sentence', () => {
    const result = mapDragRescheduleResponse(false, {
        nonFieldErrors: ['Lekcję można zaplanować wyłącznie w przyszłości.'],
    });
    assert.deepEqual(result, {
        status: 'error',
        message: 'Lekcję można zaplanować wyłącznie w przyszłości.',
    });
});

test('an empty body keeps the default message', () => {
    assert.deepEqual(mapDragRescheduleResponse(false, { fields: {} }), {
        status: 'error',
        message:
            'Nie udało się zmienić terminu jazdy. Spróbuj ponownie za chwilę.',
    });
});
