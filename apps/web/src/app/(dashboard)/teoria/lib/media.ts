import { z } from 'zod';

const normalizeString = (value: unknown): string | undefined => {
    if (typeof value !== 'string') return undefined;

    const normalized = value.trim();
    return normalized || undefined;
};

const FALLBACK_ALT = 'Materiał do pytania';

// `title` never leaves this function: the backend keeps the file name there and
// the media sync looks files up by it. It is a key, not a caption, and screen
// readers read it out as the description of a road situation.
const normalizeMediaPayload = (value: unknown) => {
    if (!value || typeof value !== 'object') return value;

    const media = value as Record<string, unknown>;
    const alt = normalizeString(media.alt) ?? FALLBACK_ALT;

    return {
        ...media,
        src: normalizeString(media.src) ?? normalizeString(media.url),
        mimeType: normalizeString(media.mimeType),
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
        description: z.string().min(1),
        alt: z.string().min(1),
    }),
);

export type TheoryQuestionMediaType = z.infer<
    typeof theoryQuestionMediaSchema
>['type'];

export type TheoryQuestionMedia = z.infer<typeof theoryQuestionMediaSchema>;
