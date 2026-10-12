import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// What the school hands over when a course ends. The backend
// decides per document whether it may be included and whether this reader may
// see it at all, the panel names the outcome, it does not re-derive it.
const completionPackageSchema = z.object({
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

// Completing a course is not blocked by these two, but the dialog names them in
// the backend's words: a certificate nobody issued and money nobody settled.
const CLOSURE_WARNING_KEYS = new Set(['completionCertificate', 'settlement']);

export const getClosureWarnings = (
    completionPackage: CompletionPackage | null,
): string[] =>
    (completionPackage?.documents ?? [])
        .filter(
            (document) =>
                CLOSURE_WARNING_KEYS.has(document.key) && document.reason,
        )
        .map((document) => document.reason);
