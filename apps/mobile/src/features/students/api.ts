import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

// One learner (course enrollment) of a school. The backend
// SchoolStudentListItemSerializer is large (instructor payload, payment,
// lesson counts, full progress); E01 renders and validates only the list-card
// subset and lets Zod strip the rest. practice done/required are DecimalFields
// that DRF serializes as strings ('12.00'), so coerce them to numbers.
export const studentSchema = z.object({
    uuid: z.string(), // enrollment uuid
    fullName: z.string(),
    category: z.string(),
    courseLabel: z.string(),
    status: z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']),
    nextLessonAt: z.string().nullable(),
    progress: z.object({
        practice: z.object({
            done: z.coerce.number(),
            required: z.coerce.number(),
        }),
    }),
});

export type Student = z.infer<typeof studentSchema>;

const studentsResponseSchema = z.object({
    items: z.array(studentSchema),
    totalCount: z.number().int(),
});

export type StudentsResponse = z.infer<typeof studentsResponseSchema>;

// First page of the school's learners. Search / status / sort filters,
// load-more, and the learner detail card are later slices (E02+).
export function fetchSchoolStudents(
    schoolUuid: string,
): Promise<StudentsResponse> {
    return fetchValidated(
        studentsResponseSchema,
        `/api/v1/schools/memberships/${schoolUuid}/students/`,
    );
}
