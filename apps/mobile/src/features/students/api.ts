import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';
import { withListLimit } from '@/lib/listPage';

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

/**
 * A learner who is active but has nobody to drive with (L26-MOB-C01).
 *
 * The desk payload carries formalities, a wait estimate, an active proposal and
 * the assignment history. The phone keeps the four facts that decide whether
 * this is today's problem: who is waiting, since when, what they are waiting
 * for, and what the office should do about it.
 */
export const waitingStudentSchema = studentSchema.extend({
    waitingSince: z.string(),
    waitingDays: z.coerce.number().int(),
    waitingForLabel: z.string(),
    // The backend already knows which of the three situations this is, so the
    // phone reads its sentence rather than reconstructing it from parts and
    // drifting away from the panel the moment either side changes.
    actionHint: z.string(),
});

export type WaitingStudent = z.infer<typeof waitingStudentSchema>;

const waitingStudentsResponseSchema = z.object({
    items: z.array(waitingStudentSchema),
    totalCount: z.number().int(),
});

export type WaitingStudentsResponse = z.infer<
    typeof waitingStudentsResponseSchema
>;

export function fetchSchoolStudentsWaitingInstructor(
    schoolUuid: string,
): Promise<WaitingStudentsResponse> {
    return fetchValidated(
        waitingStudentsResponseSchema,
        withListLimit(
            `/api/v1/schools/memberships/${schoolUuid}/students/waiting-instructor/`,
        ),
    );
}

/** What the roster may be narrowed by on a phone (L26-MOB-C01). */
export type StudentListFilters = {
    /** Name, e-mail or phone; the backend decides which of them matched. */
    search?: string;
    status?: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
};

export function buildStudentListPath(
    schoolUuid: string,
    filters: StudentListFilters = {},
): string {
    const query = new URLSearchParams();
    const search = filters.search?.trim();
    if (search) query.set('search', search);
    if (filters.status) query.set('status', filters.status);

    const base = withListLimit(
        `/api/v1/schools/memberships/${schoolUuid}/students/`,
    );
    const params = query.toString();
    return params ? `${base}&${params}` : base;
}

export function fetchSchoolStudents(
    schoolUuid: string,
    filters: StudentListFilters = {},
): Promise<StudentsResponse> {
    return fetchValidated(
        studentsResponseSchema,
        buildStudentListPath(schoolUuid, filters),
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

// One required or supplied formality (L26-KUR-02). `required` is the backend's
// answer for this course, not a fixed list: a category needs what it needs.
const studentDocumentSchema = z.object({
    uuid: z.string(),
    type: z.string(),
    typeLabel: z.string(),
    status: z.string(),
    required: z.boolean(),
    note: z.string().default(''),
    verifiedAt: z.string().nullable(),
    verifiedByName: z.string().default(''),
});

/**
 * What the course costs and whether it has been settled.
 *
 * `amount` and `refundedAmount` are null for a reader without the finance
 * capability, while the status stays: whether a course is paid for is
 * operational and the office schedules around it, but how much it costs is
 * financial (ABAC-03). Nullable rather than absent, so a screen cannot mistake
 * withheld for zero.
 */
const studentPaymentSchema = z.object({
    status: z.string(),
    amount: z.number().nullable(),
    refundedAmount: z.number().nullable(),
    paidAt: z.string().nullable(),
    refundedAt: z.string().nullable(),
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
    documents: z.array(studentDocumentSchema).default([]),
    // The `payments` ledger from the same payload is deliberately not read: the
    // backend withholds it whole from a reader without the finance capability, so
    // an empty array means either "withheld" or "never paid". This object answers
    // both questions without that ambiguity, because the status survives
    // classification even when the amount does not.
    payment: studentPaymentSchema.nullish(),
    // Hours, as the balance the school settles against. The full payload also
    // carries cancelled, no-show and late-cancellation units; those explain a
    // number the phone only needs to read.
    practiceBalance: z
        .object({
            requiredUnits: z.coerce.number(),
            completedUnits: z.coerce.number(),
            scheduledUnits: z.coerce.number(),
            remainingUnits: z.coerce.number(),
            remainingAfterScheduledUnits: z.coerce.number(),
            completionPercent: z.coerce.number(),
        })
        .nullish(),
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
