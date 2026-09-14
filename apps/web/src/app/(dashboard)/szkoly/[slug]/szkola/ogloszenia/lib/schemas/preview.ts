import { z } from 'zod';

const announcementPreviewItemSchema = z.object({
    uuid: z.uuid(),
    title: z.string(),
    date: z.coerce.date(),
    pinned: z.boolean(),
    preview: z.string(),
});

export const announcementsPreviewSchema = z
    .object({
        items: z.array(announcementPreviewItemSchema),
    })
    .transform(({ items }) => ({
        items,
        totalCount: items.length,
        pinnedCount: items.filter((item) => item.pinned).length,
    }));
