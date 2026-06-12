import { z } from 'zod';

import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';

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

export type DriverZoneReminder = z.infer<typeof driverZoneReminderSchema>;
export type DriverZoneRemindersResponse = z.infer<
    typeof driverZoneRemindersResponseSchema
>;
