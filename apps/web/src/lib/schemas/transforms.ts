import camelcaseKeys from 'camelcase-keys';
import { z } from 'zod';

export const timeSchema = z.string();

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
