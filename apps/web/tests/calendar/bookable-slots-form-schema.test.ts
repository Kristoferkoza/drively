import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { bookableSlotsFormSchema } from '@/app/(dashboard)/szkoly/[slug]/calendar/lib/schemas';

const slots = (instructorUuid: string) => ({
    schoolSlug: 'osk-test',
    instructorUuid,
    date: '2026-10-05',
    startTime: '08:00',
    endTime: '10:00',
    durationMinutes: '60',
    note: '',
});

describe('bookableSlotsFormSchema instructor', () => {
    it('refuses slots with no instructor', () => {
        const parsed = bookableSlotsFormSchema.safeParse(slots(''));

        assert.equal(parsed.success, false);
        assert.deepEqual(
            parsed.error?.issues.map((issue) => [
                issue.path.join('.'),
                issue.message,
            ]),
            [['instructorUuid', 'Wybierz instruktora.']],
        );
    });

    it('accepts slots for a chosen instructor', () => {
        const parsed = bookableSlotsFormSchema.safeParse(
            slots('22222222-2222-4222-a222-222222222222'),
        );

        assert.equal(parsed.success, true);
    });
});
