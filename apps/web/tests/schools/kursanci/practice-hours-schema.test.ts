import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    practiceHoursFormSchema,
    toPracticeHoursPayload,
} from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/schemas/practice-hours';

const form = (overrides: Record<string, string> = {}) => ({
    schoolSlug: 'osk',
    courseUuid: 'course',
    hours: '2',
    reason: 'Dodatkowe jazdy przed egzaminem',
    amount: '',
    dueOn: '',
    ...overrides,
});

const firstMessage = (overrides: Record<string, string>) =>
    practiceHoursFormSchema.safeParse(form(overrides)).error?.issues[0]
        ?.message;

describe('practice hours form', () => {
    it('sends half hours with a decimal comma and no instalment by default', () => {
        const parsed = practiceHoursFormSchema.parse(form({ hours: '1,5' }));

        assert.deepEqual(toPracticeHoursPayload(parsed), {
            hours: '1.5',
            reason: 'Dodatkowe jazdy przed egzaminem',
            amount: null,
            dueOn: null,
        });
    });

    it('sends the amount and its due date when the hours were sold', () => {
        const parsed = practiceHoursFormSchema.parse(
            form({ amount: '1 200', dueOn: '2026-11-15' }),
        );

        assert.equal(toPracticeHoursPayload(parsed).amount, 1200);
        assert.equal(toPracticeHoursPayload(parsed).dueOn, '2026-11-15');
    });

    it('refuses what the backend would refuse', () => {
        assert.equal(
            firstMessage({ hours: '0' }),
            'Podaj od 0,5 do 20 godzin.',
        );
        assert.equal(
            firstMessage({ hours: '21' }),
            'Podaj od 0,5 do 20 godzin.',
        );
        assert.equal(
            firstMessage({ hours: '1,3' }),
            'Godziny jazd dodaje się co pół godziny.',
        );
        assert.equal(
            firstMessage({ reason: '  ' }),
            'Napisz, dlaczego kurs dostaje godziny.',
        );
        assert.equal(
            firstMessage({ amount: '12,50' }),
            'Podaj kwotę w pełnych złotych albo zostaw pole puste.',
        );
        assert.equal(
            firstMessage({ amount: '400' }),
            'Podaj termin raty za dodane godziny.',
        );
    });
});
