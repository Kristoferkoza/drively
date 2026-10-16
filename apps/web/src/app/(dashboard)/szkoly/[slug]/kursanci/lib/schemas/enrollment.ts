import { z } from 'zod';

import { optionalBirthDateSchema } from '@/lib/birth-date';
import { formatIsoDate } from '@/lib/formatters/date';
import { optionalPhoneNumberSchema } from '@/lib/phone';
import { WHOLE_ZLOTY_MESSAGE, parseAmountInput } from '@/lib/whole-zloty';

// What the dialog holds, every field still the string the input gave it. Kept out
// of the `'use server'` module, because a schema imported from one reaches the
// client as a proxy and the resolver quietly stops working.
export const studentEnrollmentCreateFormSchema = z.object({
    schoolSlug: z.string().min(1),
    email: z
        .string()
        .trim()
        .min(1, 'Podaj adres e-mail kursanta.')
        .pipe(z.email('Podaj poprawny adres e-mail kursanta.')),
    firstName: z.string().min(1, 'Podaj imię kursanta.').max(150),
    lastName: z.string().min(1, 'Podaj nazwisko kursanta.').max(150),
    phone: optionalPhoneNumberSchema,
    birthDate: optionalBirthDateSchema,
    offerUuid: z.string().min(1, 'Wybierz kurs z cennika szkoły.'),
    totalPrice: z
        .string()
        .min(1, 'Podaj uzgodnioną cenę kursu.')
        .refine(
            (value) => Number.isInteger(parseAmountInput(value)),
            WHOLE_ZLOTY_MESSAGE,
        )
        .refine(
            (value) => parseAmountInput(value) >= 0,
            'Cena nie może być ujemna.',
        ),
    startedAt: z.string(),
    // Empty unless the office has several branches to choose between;
    // the dialog requires it then, and the API refuses a branch outside reach.
    branchUuid: z.uuid().or(z.literal('')),
});

export type StudentEnrollmentCreateInput = z.infer<
    typeof studentEnrollmentCreateFormSchema
>;

export const studentTheoryAccessFormSchema = z.object({
    schoolSlug: z.string().min(1),
    courseUuid: z.string().min(1),
    expiresAt: z
        .string()
        .min(1, 'Podaj datę, do której dostęp ma trwać.')
        // ISO days compare as strings; access runs to the end of the chosen day.
        .refine(
            (day) => day >= formatIsoDate(new Date()),
            'Wybierz dzisiejszy albo późniejszy dzień.',
        ),
    reason: z
        .string()
        .min(1, 'Napisz, dlaczego szkoła otwiera dostęp.')
        .max(255),
});

export type StudentTheoryAccessInput = z.infer<
    typeof studentTheoryAccessFormSchema
>;

export const studentBirthDateFormSchema = z.object({
    schoolSlug: z.string().min(1),
    courseUuid: z.string().min(1),
    birthDate: optionalBirthDateSchema.refine(
        (value) => value.length > 0,
        'Podaj datę urodzenia.',
    ),
});

export type StudentBirthDateInput = z.infer<typeof studentBirthDateFormSchema>;
