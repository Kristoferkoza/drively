import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { mapDragRescheduleResponse } from '../../src/app/(dashboard)/szkoly/[slug]/_calendar/lib/drag-reschedule-result';

test('success maps to success', () => {
    assert.deepEqual(mapDragRescheduleResponse(true, {}), {
        status: 'success',
    });
});

test('availability error code maps to needs_availability', () => {
    assert.deepEqual(
        mapDragRescheduleResponse(false, {
            availability: ['outside_instructor_availability'],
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
