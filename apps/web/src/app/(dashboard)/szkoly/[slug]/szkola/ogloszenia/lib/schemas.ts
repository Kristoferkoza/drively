import { z } from 'zod';

import { schoolSlugSchema } from '@/lib/schemas/transforms';

export const announcementDateSchema = z.coerce.date();

export const announcementSchema = z.object({
    uuid: z.uuid(),
    title: z.string().min(10).max(150),
    content: z.string().min(10).max(1000),
    date: announcementDateSchema,
    pinned: z.boolean(),
    visibility: z.enum(['STAFF', 'PUBLIC']).default('STAFF'),
    authorName: z.string().min(1),
    editedAt: announcementDateSchema.nullable(),
    preview: z.string().optional(),
});

export type Announcement = z.infer<typeof announcementSchema>;

export const announcementsSchema = z.array(announcementSchema);

export const createAnnouncementSchema = z.object({
    schoolSlug: schoolSlugSchema,
    title: z
        .string()
        .trim()
        .min(10, { error: 'Tytuł musi mieć co najmniej 10 znaków.' })
        .max(150, { error: 'Tytuł może mieć maksymalnie 150 znaków.' }),
    content: z
        .string()
        .trim()
        .min(10, { error: 'Treść musi mieć co najmniej 10 znaków.' })
        .max(1000, { error: 'Treść może mieć maksymalnie 1000 znaków.' }),
    pinned: z.boolean(),
    deadline: z.string().optional(),
});

const announcementTitleSchema = z
    .string()
    .trim()
    .min(10, { error: 'Tytuł musi mieć co najmniej 10 znaków.' })
    .max(150, { error: 'Tytuł może mieć maksymalnie 150 znaków.' });

const announcementContentSchema = z
    .string()
    .trim()
    .min(10, { error: 'Treść musi mieć co najmniej 10 znaków.' })
    .max(1000, { error: 'Treść może mieć maksymalnie 1000 znaków.' });

export const announcementEditFormSchema = z.object({
    title: announcementTitleSchema,
    content: announcementContentSchema,
    pinned: z.boolean(),
});

export type AnnouncementEditFormInput = z.input<
    typeof announcementEditFormSchema
>;
export type AnnouncementEditFormData = z.output<
    typeof announcementEditFormSchema
>;

export const updateAnnouncementSchema = z.object({
    title: announcementTitleSchema.optional(),
    content: announcementContentSchema.optional(),
    pinned: z.boolean().optional(),
});

export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>;
