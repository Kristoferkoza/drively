import camelcaseKeys from 'camelcase-keys';
import { z } from 'zod';

export const timeSchema = z.string();

// Deliberately not `z.uuid()`: the segment is `DrivingSchool.slug`. The value
// only travels from the URL a request already came from back into the API path,
// and the backend re-checks membership on every call, so shape is all this has
// to assert.
export const schoolSlugSchema = z.string().min(1);

export const dateSchema = z.iso
    .date()
    .transform((date: string) => new Date(date));

export const dateTimeSchema = z.iso
    .datetime({ offset: true })
    .transform((date: string) => new Date(date));

export const createRawSchema = <S extends z.ZodTypeAny>(schema: S) =>
    z.preprocess(
        (raw: unknown) =>
            camelcaseKeys(raw as Record<string, unknown>, { deep: true }),
        schema,
    ) as z.ZodType<z.output<S>, z.input<S>>;
