import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import {
    courseDocumentSchema,
    courseDocumentStatusSchema,
    courseDocumentTypeSchema,
} from '@/lib/course-readiness/schemas';
import { createRawSchema, schoolSlugSchema } from '@/lib/schemas/transforms';

export const schoolCourseDocumentSchema = courseDocumentSchema.extend({
    studentName: z.string(),
    studentEmail: z.email(),
    enrollmentUuid: z.uuid(),
    category: licenseCategoryCodeSchema,
    courseLabel: z.string(),
});

export const schoolCourseDocumentListResponseSchema = z.object({
    items: z.array(schoolCourseDocumentSchema),
    totalCount: z.number().int().min(0),
    missingCount: z.number().int().min(0),
    needsCorrectionCount: z.number().int().min(0),
    acceptedCount: z.number().int().min(0),
});

export const schoolCourseDocumentUpdateSchema = z.object({
    schoolSlug: schoolSlugSchema,
    documentUuid: z.uuid(),
    status: courseDocumentStatusSchema,
    documentNumber: z.string().max(64),
    note: z.string().max(255),
});

export const rawSchoolCourseDocumentListResponseSchema = createRawSchema(
    schoolCourseDocumentListResponseSchema,
);
export const rawSchoolCourseDocumentSchema = createRawSchema(
    schoolCourseDocumentSchema,
);

export { courseDocumentStatusSchema, courseDocumentTypeSchema };

export type SchoolCourseDocument = z.infer<typeof schoolCourseDocumentSchema>;
export type SchoolCourseDocumentListResponse = z.infer<
    typeof schoolCourseDocumentListResponseSchema
>;
export type SchoolCourseDocumentUpdateInput = z.infer<
    typeof schoolCourseDocumentUpdateSchema
>;
