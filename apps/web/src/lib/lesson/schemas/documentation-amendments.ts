import z from 'zod';

import { paginatedSchema } from '@/lib/pagination';
import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

export const lessonEntryAmendmentStatusSchema = z.preprocess(
    (value: unknown) =>
        typeof value === 'string' ? value.toLowerCase() : value,
    z.enum(['pending', 'approved', 'rejected']),
);

// Not a closed list on this side: the backend sends the correctable fields with
// the amendment list and validates the name on POST anyway. A local enum meant a
// field added on the server made the whole list fail to parse.
export const lessonEntryAmendmentFieldNameSchema = z.string().min(1);

export const lessonEntryAmendmentSchema = z.object({
    uuid: z.uuid(),
    status: lessonEntryAmendmentStatusSchema,
    statusLabel: z.string().min(1),
    fieldName: lessonEntryAmendmentFieldNameSchema,
    fieldLabel: z.string().min(1),
    oldValueHash: z.string().min(1),
    newValue: z.string().min(1),
    reason: z.string().min(1),
    resolutionNote: z.string().default(''),
    requestedByName: z.string().default(''),
    resolvedByName: z.string().default(''),
    resolvedAt: dateTimeSchema.nullable().optional(),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

const lessonEntryAmendmentListResponseSchema = paginatedSchema(
    lessonEntryAmendmentSchema,
).extend({
    // The correctable fields, the same map the POST validates against. The schema
    // used to drop it and the form kept a hardcoded copy, so the panel could offer
    // a field the write would refuse.
    fields: z.record(z.string(), z.string()).default({}),
    // A list, not a dict keyed by status: `createRawSchema` camelCases keys
    // recursively, so a dict would arrive as `{cancelled, noShow}` and stop
    // matching the raw status values the write expects.
    statusOptions: z
        .array(z.object({ status: z.string(), label: z.string() }))
        .default([]),
});

export const rawLessonEntryAmendmentSchema = createRawSchema(
    lessonEntryAmendmentSchema,
);

export const rawLessonEntryAmendmentListResponseSchema = createRawSchema(
    lessonEntryAmendmentListResponseSchema,
);

export const lessonEntryAmendmentResolutionPayloadSchema = z.object({
    resolutionNote: z
        .string()
        .max(2000)
        .transform((value) => value.trim())
        .optional(),
});

export const lessonEntryAmendmentCreatePayloadSchema = z.object({
    fieldName: lessonEntryAmendmentFieldNameSchema,
    newValue: z
        .string()
        .max(2000, 'Najwyżej 2000 znaków.')
        .transform((value) => value.trim())
        .refine((value) => value.length > 0, {
            message: 'Podaj nową wartość korekty.',
        }),
    reason: z
        .string()
        .max(2000, 'Najwyżej 2000 znaków.')
        .transform((value) => value.trim())
        .refine((value) => value.length > 0, {
            message: 'Podaj powód korekty.',
        }),
});

export type LessonEntryAmendmentStatus = z.infer<
    typeof lessonEntryAmendmentStatusSchema
>;

export type LessonEntryAmendmentFieldName = z.infer<
    typeof lessonEntryAmendmentFieldNameSchema
>;

export type LessonEntryAmendment = z.infer<typeof lessonEntryAmendmentSchema>;

export type LessonEntryAmendmentListResponse = z.infer<
    typeof lessonEntryAmendmentListResponseSchema
>;

export type LessonEntryAmendmentResolutionPayload = z.output<
    typeof lessonEntryAmendmentResolutionPayloadSchema
>;

export type LessonEntryAmendmentCreatePayload = z.output<
    typeof lessonEntryAmendmentCreatePayloadSchema
>;
