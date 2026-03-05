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
    title: z.string().min(10).max(150),
    content: z.string().min(10).max(1000),
    pinned: z.boolean(),
    deadline: dateSchema,
})
