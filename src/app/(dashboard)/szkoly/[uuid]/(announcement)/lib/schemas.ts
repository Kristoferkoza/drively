import { z } from 'zod';

import { dateSchema } from '@/lib/schemas/transforms';

export const announcementSchema = z.object({
    uuid: z.uuid(),
    title: z.string(),
    date: dateSchema,
    pinned: z.boolean(),
    preview: z.string(),
});

export type Announcement = z.infer<typeof announcementSchema>;

export const announcementsPreviewSchema = z
    .object({
        items: z.array(announcementSchema),
    })
    .transform(({ items }) => ({
        items,
        totalCount: items.length,
        pinnedCount: items.filter((i) => i.pinned).length,
    }));

export type AnnouncementsPreview = z.infer<typeof announcementsPreviewSchema>;
