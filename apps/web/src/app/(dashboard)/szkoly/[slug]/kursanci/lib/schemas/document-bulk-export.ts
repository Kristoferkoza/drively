import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// The same end-of-course question asked about a whole selection. The backend
// applies the same scope and per-document permissions as the single-course package.
const documentBulkExportSchema = z.object({
    fileName: z.string(),
    courseCount: z.number(),
    documentCount: z.number(),
    skippedCount: z.number(),
    maxCourses: z.number(),
    maxDownloadCourses: z.number(),
    courses: z.array(
        z.object({
            enrollmentUuid: z.string(),
            studentName: z.string(),
            closedAt: dateTimeSchema.nullable(),
            documentCount: z.number(),
            // Absent on a preview, which reports counts only.
            documents: z
                .array(
                    z.object({
                        key: z.string(),
                        title: z.string(),
                        available: z.boolean(),
                        reason: z.string(),
                        route: z.string(),
                    }),
                )
                .optional(),
        }),
    ),
    skipped: z.array(
        z.object({
            enrollmentUuid: z.string(),
            studentName: z.string(),
            reason: z.string(),
        }),
    ),
});

export const rawDocumentBulkExportSchema = createRawSchema(
    documentBulkExportSchema,
);

export type DocumentBulkExport = z.infer<typeof documentBulkExportSchema>;
