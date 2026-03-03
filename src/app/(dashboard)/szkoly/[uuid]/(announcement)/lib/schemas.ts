import { z } from 'zod';

import { dateSchema } from '@/lib/schemas/transforms';

export const announcementSchema = z.object({
    uuid: z.uuid(),
    title: z.string().min(1).max(160),
    date: dateSchema, // Date
    pinned: z.boolean().default(false),
    preview: z.string(),
});

export type Announcement = z.infer<typeof announcementSchema>;

export const announcementsPreviewSchema = z
    .object({
        items: z.array(announcementSchema).default([]),
    })
    .transform(({ items }) => ({
        items,
        totalCount: items.length,
        pinnedCount: items.filter((i) => i.pinned).length,
    }));

export type AnnouncementsPreview = z.infer<typeof announcementsPreviewSchema>;
