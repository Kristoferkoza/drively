import camelcaseKeys from 'camelcase-keys';
import { z } from 'zod';

export const timeSchema = z.string();

// Deliberately not `z.uuid()`: the segment is a slug. It only travels from the URL
// a request came from back into the API path, and the backend re-checks membership
// on every call, so shape is all this has to assert.
export const schoolSlugSchema = z.string().min(1);

// A checkbox arrives as `on` from a native form and as a boolean from a controlled one.
export const booleanFormValueSchema = z.preprocess(
    (value) => value === true || value === 'true' || value === 'on',
    z.boolean(),
);

export const nonnegativeIntegerFormValueSchema = z.coerce
    .number()
    .int()
    .nonnegative();

export const dateSchema = z.iso
    .date()
    .transform((date: string) => new Date(date));

export const dateTimeSchema = z.iso
    .datetime({ offset: true })
    .transform((date: string) => new Date(date));

export const createRawSchema = <S extends z.ZodType>(schema: S) =>
    z.preprocess(
        (raw: unknown) =>
            camelcaseKeys(raw as Record<string, unknown>, { deep: true }),
        schema,
    ) as z.ZodType<z.output<S>, z.input<S>>;

// DRF sends a Decimal as text ("1.50"); the number is what a formatter can print in Polish.
export const decimalNumberSchema = z.preprocess((value) => {
    if (typeof value === 'string' && value.trim() !== '') {
        return Number(value);
    }
    return value;
}, z.number());

export const nullableDecimalNumberSchema = z.preprocess((value) => {
    if (value === '' || value == null) return null;
    if (typeof value === 'string') return Number(value);
    return value;
}, z.number().nullable());
