import { z } from 'zod';

import { formatDateTime } from '@/lib/formatters/date';
import { formatMinutesDuration } from '@/lib/formatters/number';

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
            return formatDateTime(date);
        }
    }

    if (limit.retryAfterSeconds) {
        const totalMinutes = Math.max(
            1,
            Math.ceil(limit.retryAfterSeconds / 60),
        );
        return `za ok. ${formatMinutesDuration(totalMinutes)}`;
    }

    return 'po odnowieniu limitu';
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
