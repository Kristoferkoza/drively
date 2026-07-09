import { z } from 'zod';

export const announcementPreviewItemSchema = z.object({
    uuid: z.uuid(),
    title: z.string(),
    date: z.coerce.date(),
    pinned: z.boolean(),
    preview: z.string(),
});

export type AnnouncementPreviewItem = z.infer<
    typeof announcementPreviewItemSchema
>;

export const announcementsPreviewSchema = z
    .object({
        items: z.array(announcementPreviewItemSchema),
    })
    .transform(({ items }) => ({
        items,
        totalCount: items.length,
        pinnedCount: items.filter((item) => item.pinned).length,
    }));

export type AnnouncementsPreview = z.infer<typeof announcementsPreviewSchema>;
