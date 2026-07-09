import { z } from 'zod';

const normalizeString = (value: unknown): string | undefined => {
    if (typeof value !== 'string') return undefined;

    const normalized = value.trim();
    return normalized || undefined;
};

const normalizeMediaPayload = (value: unknown) => {
    if (!value || typeof value !== 'object') return value;

    const media = value as Record<string, unknown>;
    const title = normalizeString(media.title) ?? 'Materiał do pytania';
    const alt = normalizeString(media.alt) ?? title;

    return {
        ...media,
        src: normalizeString(media.src) ?? normalizeString(media.url),
        title,
        description: normalizeString(media.description) ?? alt,
        alt,
    };
};

export const theoryQuestionMediaSchema = z.preprocess(
    normalizeMediaPayload,
    z.object({
        type: z.enum(['image', 'video']),
        src: z.string().min(1).optional(),
        mimeType: z.string().min(1).optional(),
        captionsSrc: z.string().min(1).optional(),
        captionsLabel: z.string().min(1).optional(),
        title: z.string().min(1),
        description: z.string().min(1),
        alt: z.string().min(1),
    }),
);

export type TheoryQuestionMediaType = z.infer<
    typeof theoryQuestionMediaSchema
>['type'];

export type TheoryQuestionMedia = z.infer<typeof theoryQuestionMediaSchema>;
