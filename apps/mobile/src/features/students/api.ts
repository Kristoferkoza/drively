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

// The learner's card as staff sees it. SchoolStudentDetailSerializer answers
// with the list item plus documents, payments, exams, notes, assignment history,
// proposals, a timeline and a wait estimate - a desk payload. The phone keeps
// what somebody standing in front of the learner needs: who they are, how to
// reach them, how far along they are, and what is going wrong.
const studentRiskSchema = z.object({
    id: z.string(),
    severity: z.string(),
    title: z.string(),
    description: z.string().default(''),
});

const progressPartSchema = z.object({
    done: z.coerce.number(),
    required: z.coerce.number(),
});

const studentDetailSchema = z.object({
    uuid: z.string(),
    fullName: z.string(),
    email: z.string().default(''),
    phoneNumber: z.string().default(''),
    category: z.string(),
    courseLabel: z.string().default(''),
    status: z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']),
    startedAt: z.string().nullable(),
    lastLessonAt: z.string().nullable(),
    nextLessonAt: z.string().nullable(),
    instructor: z
        .object({
            name: z.string().default(''),
            assigned: z.boolean().default(false),
        })
        .nullish(),
    progress: z.object({
        theory: progressPartSchema.nullish(),
        firstAid: progressPartSchema.nullish(),
        practice: progressPartSchema,
    }),
    // Ranked by the backend; the client neither re-scores nor re-orders them.
    risks: z.array(studentRiskSchema).default([]),
});

export type StudentRisk = z.infer<typeof studentRiskSchema>;
export type StudentDetail = z.infer<typeof studentDetailSchema>;

export function fetchSchoolStudent(
    schoolUuid: string,
    enrollmentUuid: string,
): Promise<StudentDetail> {
    return fetchValidated(
        studentDetailSchema,
        `/api/v1/schools/memberships/${schoolUuid}/students/${enrollmentUuid}/`,
    );
}
