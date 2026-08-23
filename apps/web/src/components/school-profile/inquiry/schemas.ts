import { z } from 'zod';

/**
 * L26-MKT-01: a learner asking one school a question without enrolling.
 *
 * Four fields, and the shortness is the feature: the owner's ruling of
 * 2026-07-31 is that fewer fields mean more inquiries actually sent, and that a
 * school receiving personal data about somebody it has no relationship with yet
 * gets exactly enough to call back. The backend validates all of this again.
 */

// A Polish domestic number. Loosely checked, like the B2B form: a learner with
// a foreign number is still a learner.
const MINIMUM_PHONE_DIGITS = 9;

export const studentInquirySchema = z
    .object({
        schoolUuid: z.string().min(1),
        name: z.string().trim().min(2, 'Podaj imię.').max(100),
        // L26-MKT-04: empty when the learner is queueing for a named offer, and
        // the category is then that offer's. Asking twice would let them differ.
        category: z.string().max(8).default(''),
        courseOfferUuid: z.string().default(''),
        phone: z.string().trim().max(32),
        email: z.union([
            z.email('Podaj poprawny adres e-mail.'),
            z.literal(''),
        ]),
        message: z.string().trim().max(1000),
    })
    .superRefine((data, ctx) => {
        const hasEnoughPhoneDigits =
            (data.phone.match(/\d/g) ?? []).length >= MINIMUM_PHONE_DIGITS;
        if (hasEnoughPhoneDigits || data.email !== '') return;

        // Two different situations, two different messages (QA-DESIGN-057):
        // leaving both fields empty needs a different answer than typing a
        // phone number that is simply too short.
        ctx.addIssue({
            code: 'custom',
            path: ['phone'],
            message:
                data.phone === ''
                    ? 'Zostaw telefon albo e-mail, inaczej szkoła nie odpowie.'
                    : 'Numer telefonu jest za krótki.',
        });
    })
    .refine((data) => data.category !== '' || data.courseOfferUuid !== '', {
        path: ['category'],
        message: 'Wybierz kategorię.',
    });
