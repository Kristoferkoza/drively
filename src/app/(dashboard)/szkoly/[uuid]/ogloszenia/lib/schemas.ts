import { z } from 'zod';

import { dateSchema } from '@/lib/schemas/transforms';

export const announcementSchema = z.object({
    uuid: z.uuid(),
    title: z.string().min(10).max(150),
    content: z.string().min(10).max(1000),
    date: dateSchema,
    pinned: z.boolean(),
    authorName: z.string().min(1),
    editedAt: dateSchema.nullable(),
});

export type Announcement = z.infer<typeof announcementSchema>;

export const announcementsSchema = z.array(announcementSchema);

// CREATE
export const createAnnouncementSchema = z.object({
    title: z
        .string()
        .trim()
        .min(10, 'Tytuł musi mieć co najmniej 10 znaków.')
        .max(150, 'Tytuł może mieć maksymalnie 150 znaków.'),
    content: z
        .string()
        .trim()
        .min(10, 'Treść musi mieć co najmniej 10 znaków.')
        .max(1000, 'Treść może mieć maksymalnie 1000 znaków.'),
    pinned: z.boolean(),
    deadline: z.string(),
});
