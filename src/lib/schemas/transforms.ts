import camelcaseKeys from 'camelcase-keys';
import { z } from 'zod';

// TODO: validate time ISO string with timezone offset
export const timeSchema = z.string();

export const dateSchema = z.iso.date().transform((date) => new Date(date));

export const dateTimeSchema = z.iso
    .datetime({ offset: true })
    .transform((date) => new Date(date));

export const createRawSchema = <S extends z.ZodTypeAny>(schema: S) =>
    z.preprocess(
        (raw) => camelcaseKeys(raw as Record<string, unknown>, { deep: true }),
        schema,
    ) as z.ZodType<z.output<S>, z.input<S>>;
