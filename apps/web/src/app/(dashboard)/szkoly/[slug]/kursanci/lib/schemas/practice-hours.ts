import { z } from 'zod';

import { normalizeAmountInput } from './installment';

// Typed as "2" or "1,5"; the backend takes half hours, from 0.5 to 20 at a time.
const parseHours = (value: string) => Number(value.trim().replace(',', '.'));
const parseAmount = (value: string) => Number(normalizeAmountInput(value));

// What the dialog holds. Kept out of the `'use server'` module, whose exports reach
// the client as proxies.
export const practiceHoursFormSchema = z
    .object({
        schoolSlug: z.string().min(1),
        courseUuid: z.string().min(1),
        hours: z
            .string()
            .min(1, 'Podaj liczbę godzin.')
            .refine((value) => {
                const hours = parseHours(value);
                return Number.isFinite(hours) && hours >= 0.5 && hours <= 20;
            }, 'Podaj od 0,5 do 20 godzin.')
            .refine(
                (value) => Number.isInteger(parseHours(value) * 2),
                'Godziny jazd dodaje się co pół godziny.',
            ),
        reason: z
            .string()
            .trim()
            .min(1, 'Napisz, dlaczego kurs dostaje godziny.')
            .max(255),
        amount: z
            .string()
            .refine(
                (value) =>
                    value.trim() === '' ||
                    (Number.isInteger(parseAmount(value)) &&
                        parseAmount(value) > 0),
                'Podaj kwotę w pełnych złotych albo zostaw pole puste.',
            ),
        dueOn: z.string(),
    })
    .refine((values) => values.amount.trim() === '' || values.dueOn !== '', {
        path: ['dueOn'],
        message: 'Podaj termin raty za dodane godziny.',
    });

export type PracticeHoursInput = z.infer<typeof practiceHoursFormSchema>;

export interface PracticeHoursPayload {
    hours: string;
    reason: string;
    amount: number | null;
    dueOn: string | null;
}

export const toPracticeHoursPayload = (
    input: PracticeHoursInput,
): PracticeHoursPayload => {
    const sold = input.amount.trim() !== '';

    return {
        hours: parseHours(input.hours).toFixed(1),
        reason: input.reason,
        amount: sold ? parseAmount(input.amount) : null,
        dueOn: sold ? input.dueOn : null,
    };
};
