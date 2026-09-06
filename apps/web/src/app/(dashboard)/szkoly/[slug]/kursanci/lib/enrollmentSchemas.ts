import { z } from 'zod';

import { normalizeAmountInput } from './installmentSchemas';

// PANEL-01: the office putting a learner on a course, without a checkout.
// What the dialog holds, where every field is still the string the input gave
// it. Same shape, no coercion: the resolver validates what the person typed,
// and the action above turns it into the payload. Kept in this file rather
// than beside the action, because a schema imported from a `'use server'`
// module reaches the client as a proxy and the resolver quietly stops working.
export const studentEnrollmentCreateFormSchema = z.object({
    schoolSlug: z.string().min(1),
    email: z.email('Podaj adres e-mail kursanta.'),
    firstName: z.string().min(1, 'Podaj imię kursanta.').max(150),
    lastName: z.string().min(1, 'Podaj nazwisko kursanta.').max(150),
    phone: z.string().max(32),
    offerUuid: z.string().min(1, 'Wybierz kurs z cennika szkoły.'),
    totalPrice: z
        .string()
        .min(1, 'Podaj uzgodnioną cenę kursu.')
        .refine(
            (value) => Number.isInteger(Number(normalizeAmountInput(value))),
            'Cena musi być liczbą całkowitą w złotych.',
        )
        .refine(
            (value) => Number(normalizeAmountInput(value)) >= 0,
            'Cena nie może być ujemna.',
        ),
    startedAt: z.string(),
    // QA-30: empty unless the office has several branches to choose between;
    // the dialog requires it then, and the API refuses a branch outside reach.
    branchUuid: z.uuid().or(z.literal('')),
});

export type StudentEnrollmentCreateInput = z.infer<
    typeof studentEnrollmentCreateFormSchema
>;

export const studentTheoryAccessFormSchema = z.object({
    schoolSlug: z.string().min(1),
    courseUuid: z.string().min(1),
    expiresAt: z.string().min(1, 'Podaj datę, do której dostęp ma trwać.'),
    reason: z
        .string()
        .min(1, 'Napisz, dlaczego szkoła otwiera dostęp.')
        .max(255),
});

export type StudentTheoryAccessInput = z.infer<
    typeof studentTheoryAccessFormSchema
>;
