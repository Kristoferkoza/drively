import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import {
    courseDocumentSchema,
    courseDocumentStatusSchema,
} from '@/lib/course-readiness/schemas';
import { paginatedSchema } from '@/lib/pagination';
import { createRawSchema, schoolSlugSchema } from '@/lib/schemas/transforms';

const schoolCourseDocumentSchema = courseDocumentSchema.extend({
    studentName: z.string(),
    studentEmail: z.email(),
    enrollmentUuid: z.uuid(),
    category: licenseCategoryCodeSchema,
    courseLabel: z.string(),
});

const schoolCourseDocumentListResponseSchema = paginatedSchema(
    schoolCourseDocumentSchema,
).extend({
    missingCount: z.number().int().min(0),
    // Delivered and waiting on the school: received or under review.
    toReviewCount: z.number().int().min(0),
    needsCorrectionCount: z.number().int().min(0),
    acceptedCount: z.number().int().min(0),
});

export const schoolCourseDocumentUpdateSchema = z.object({
    schoolSlug: schoolSlugSchema,
    documentUuid: z.uuid(),
    status: courseDocumentStatusSchema,
    documentNumber: z.string().max(64),
    note: z.string().max(255),
    expectedUpdatedAt: z.iso.datetime({ offset: true }),
});

export const rawSchoolCourseDocumentListResponseSchema = createRawSchema(
    schoolCourseDocumentListResponseSchema,
);
export const rawSchoolCourseDocumentSchema = createRawSchema(
    schoolCourseDocumentSchema,
);

export type SchoolCourseDocument = z.infer<typeof schoolCourseDocumentSchema>;
export type SchoolCourseDocumentListResponse = z.infer<
    typeof schoolCourseDocumentListResponseSchema
>;
export type SchoolCourseDocumentUpdateInput = z.infer<
    typeof schoolCourseDocumentUpdateSchema
>;
