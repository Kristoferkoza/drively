import { z } from 'zod';

// The answer to a request that e-mailed a link: the backend's sentence, and how
// long the link works, worded from the setting that expires it.
export const linkSentSchema = z.object({
    detail: z.string().optional(),
    linkLifetime: z.string().optional(),
});

export type LinkSent = z.infer<typeof linkSentSchema>;

export const readLinkSent = async (response: Response): Promise<LinkSent> => {
    const parsed = linkSentSchema.safeParse(
        await response.json().catch(() => null),
    );
    return parsed.success ? parsed.data : {};
};
