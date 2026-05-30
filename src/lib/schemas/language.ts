import z from 'zod';

export const languageSchema = z.enum(['pl', 'en', 'uk', 'ru']).default('pl');

export type Language = z.infer<typeof languageSchema>;
