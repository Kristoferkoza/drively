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

export const extractMediaUploadLimit = (
    raw: unknown,
): MediaUploadLimit | null => {
    const root = toRecord(raw);
    if (!root) return null;

    const nestedLimit = toRecord(root.mediaLimit) ?? toRecord(root.media_limit);
    const candidate = nestedLimit ?? root;
    const available = getBooleanValue(candidate.available);

    const retryAfterSeconds =
        getNumberValue(candidate.retryAfterSeconds) ??
        getNumberValue(candidate.retry_after_seconds);
    const availableAt =
        getStringValue(candidate.availableAt) ??
        getStringValue(candidate.available_at);

    if (available === null && retryAfterSeconds === null && !availableAt) {
        return null;
    }

    return {
        available: available ?? false,
        retryAfterSeconds,
        availableAt,
    };
};

const toRecord = (value: unknown): Record<string, unknown> | null => {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
};

const getBooleanValue = (value: unknown): boolean | null => {
    if (typeof value === 'boolean') return value;
    return null;
};

const getNumberValue = (value: unknown): number | null => {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value !== 'string') return null;

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
};

const getStringValue = (value: unknown): string | null => {
    return typeof value === 'string' && value.length > 0 ? value : null;
};
