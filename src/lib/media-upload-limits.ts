import { z } from 'zod';

export const mediaUploadLimitSchema = z.object({
    available: z.boolean(),
    retryAfterSeconds: z.number().nullable(),
    availableAt: z.string().nullable(),
});

export type MediaUploadLimit = z.infer<typeof mediaUploadLimitSchema>;

export type MediaUploadResult = {
    imageUrl: string;
    uploadLimit?: MediaUploadLimit;
};

export const isMediaUploadLocked = (limit?: MediaUploadLimit | null) =>
    limit ? !limit.available : false;

export const formatMediaUploadAvailability = (
    limit?: MediaUploadLimit | null,
): string | null => {
    if (!limit || limit.available) return null;

    if (limit.availableAt) {
        const date = new Date(limit.availableAt);
        if (!Number.isNaN(date.getTime())) {
            return new Intl.DateTimeFormat('pl-PL', {
                dateStyle: 'short',
                timeStyle: 'short',
            }).format(date);
        }
    }

    if (limit.retryAfterSeconds) {
        const totalMinutes = Math.max(
            1,
            Math.ceil(limit.retryAfterSeconds / 60),
        );
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;

        if (hours > 0 && minutes > 0) {
            return `za ok. ${hours} godz. ${minutes} min`;
        }
        if (hours > 0) return `za ok. ${hours} godz.`;
        return `za ok. ${minutes} min`;
    }

    return 'po upływie limitu 12 godzin';
};

const mediaUploadLimitErrorSchema = z.object({
    mediaLimit: mediaUploadLimitSchema,
});

export const extractMediaUploadLimit = (
    raw: unknown,
): MediaUploadLimit | null => {
    const parsed = mediaUploadLimitErrorSchema.safeParse(raw);
    return parsed.success ? parsed.data.mediaLimit : null;
};
