import { z } from 'zod';

import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';
import type { FormState } from '@/types/formState';

import { driverZoneReminderTypeSchema } from './enums';

export const driverZoneReminderSchema = z.object({
    uuid: z.uuid(),
    title: z.string(),
    reminderType: driverZoneReminderTypeSchema,
    dueDate: dateSchema,
    notifyDaysBefore: z.number().int().min(0).max(60),
    repeatIntervalMonths: z.number().int().min(1).max(36).nullable(),
    note: z.string(),
    isActive: z.boolean(),
    completedAt: dateTimeSchema.nullable(),
    lastNotifiedAt: dateTimeSchema.nullable(),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

export const driverZoneRemindersResponseSchema = z.object({
    items: z.array(driverZoneReminderSchema),
});

export const reminderFormSchema = z.object({
    title: z
        .string()
        .trim()
        .min(1, 'Podaj nazwę przypomnienia.')
        .max(140, 'Nazwa może mieć maksymalnie 140 znaków.'),
    reminderType: driverZoneReminderTypeSchema,
    dueDate: z
        .string()
        .trim()
        .min(1, 'Wybierz termin przypomnienia.')
        .refine((value) => z.iso.date().safeParse(value).success, {
            message: 'Podaj poprawną datę.',
        }),
    notifyDaysBefore: z.coerce
        .number()
        .int('Podaj pełną liczbę dni.')
        .min(0, 'Liczba dni nie może być ujemna.')
        .max(60, 'Przypomnienie możesz ustawić maksymalnie 60 dni wcześniej.'),
    repeatIntervalMonths: z.preprocess(
        (value) => (value === '' || value == null ? null : value),
        z.coerce
            .number()
            .int('Podaj pełną liczbę miesięcy.')
            .min(1, 'Powtarzanie musi mieć co najmniej 1 miesiąc.')
            .max(36, 'Powtarzanie może mieć maksymalnie 36 miesięcy.')
            .nullable(),
    ),
    note: z
        .string()
        .trim()
        .max(500, 'Notatka może mieć maksymalnie 500 znaków.')
        .default(''),
});

export type DriverZoneReminder = z.infer<typeof driverZoneReminderSchema>;
export type DriverZoneRemindersResponse = z.infer<
    typeof driverZoneRemindersResponseSchema
>;
export type ReminderFormData = z.infer<typeof reminderFormSchema>;
export type ReminderFormField = keyof ReminderFormData;

export interface ReminderFormState extends FormState {
    fieldErrors?: Partial<Record<ReminderFormField, string>>;
}
