import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// L26-DOC-06: what the school hands over when a course ends. The backend
// decides per document whether it may be included and whether this reader may
// see it at all — the panel names the outcome, it does not re-derive it.
export const completionPackageSchema = z.object({
    closedAt: dateTimeSchema.nullable(),
    isClosed: z.boolean(),
    documents: z.array(
        z.object({
            key: z.string(),
            title: z.string(),
            available: z.boolean(),
            reason: z.string(),
            route: z.string(),
        }),
    ),
    readyCount: z.number(),
    totalCount: z.number(),
});

export const rawCompletionPackageSchema = createRawSchema(
    completionPackageSchema,
);

export type CompletionPackage = z.infer<typeof completionPackageSchema>;
