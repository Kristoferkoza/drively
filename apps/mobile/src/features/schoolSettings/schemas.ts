import { z } from 'zod';

// The rules mirror the web settings form, so the backend never arbitrates between
// two front-end opinions; its own limits come back as field errors.
const optionalEmail = z
    .string()
    .trim()
    .refine((value) => value === '' || z.email().safeParse(value).success, {
        error: 'Podaj poprawny adres e-mail.',
    });

const optionalUrl = z
    .string()
    .trim()
    .refine((value) => value === '' || z.url().safeParse(value).success, {
        error: 'Podaj poprawny adres strony internetowej.',
    });

export const schoolContactSchema = z.object({
    phone: z.string().trim(),
    email: optionalEmail,
    website: optionalUrl,
    openingHours: z.string().trim(),
    description: z.string().trim(),
});

export type SchoolContactValues = z.infer<typeof schoolContactSchema>;

const FIELDS = Object.keys(
    schoolContactSchema.shape,
) as (keyof SchoolContactValues)[];

const isRecord = (value: unknown): value is Record<string, unknown> =>
    value !== null && typeof value === 'object' && !Array.isArray(value);

// The PATCH nests the fields under `data`, and a validation refusal answers in
// the same shape, so each message can go back to the field that caused it.
export function contactFieldErrors(
    body: unknown,
): Partial<Record<keyof SchoolContactValues, string>> {
    const fields = isRecord(body) && isRecord(body.data) ? body.data : {};
    const errors: Partial<Record<keyof SchoolContactValues, string>> = {};
    for (const field of FIELDS) {
        const messages = fields[field];
        const first: unknown = Array.isArray(messages)
            ? (messages as unknown[])[0]
            : messages;
        if (typeof first === 'string' && first) errors[field] = first;
    }
    return errors;
}
