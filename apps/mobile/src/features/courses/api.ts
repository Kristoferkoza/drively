import { z } from 'zod';

import { ApiError, apiFetch, fetchValidated } from '@/lib/api/client';

import { type StateExamPayload } from './stateExamDraft';

const courseStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']);
export type CourseStatus = z.infer<typeof courseStatusSchema>;

// The next lesson, as the enrollment payload already carries it. Widened for
// the "Co teraz?" feed (L26-MOB-L02), which needs the actual appointment rather
// than just its timestamp: a proposal and a confirmed lesson are two different
// things to tell the learner.
const nextLessonSchema = z.object({
    uuid: z.string(),
    // Lowercased by the serializer: 'proposed', 'scheduled', ...
    status: z.string(),
    date: z.string(),
    startTime: z.string(),
    endTime: z.string(),
    instructorName: z.string().default(''),
    startLocation: z.string().default(''),
    canReschedule: z.boolean().default(false),
});

// Subset of GET /api/v1/schools/my-courses/ (backend CourseEnrollmentSerializer,
// camelCase). Zod strips the fields no screen reads yet (exams, chat, review,
// offer/variant, prices).
// ponytail: still a subset; widen per screen rather than mirroring the whole
// serializer.
const myCourseSchema = z.object({
    uuid: z.string(),
    category: z.string().min(1),
    courseLabel: z.string().optional(),
    status: courseStatusSchema,
    school: z.object({
        name: z.string().min(1),
        city: z.string().min(1),
    }),
    instructor: z
        .object({
            name: z.string().default(''),
            assigned: z.boolean().default(false),
        })
        .nullish(),
    nextLessonAt: z.string().nullable(),
    nextLesson: nextLessonSchema.nullish(),
    // L26-MOB-C03: how many messages from the school this learner has not read.
    // Without it the only way to learn about a message was to open the thread,
    // so a question from the office waited until somebody got curious.
    chatUnreadCount: z.coerce.number().int().default(0),
    payment: z
        .object({
            status: z.string(),
            amount: z.number(),
        })
        .nullish(),
    progress: z.object({
        theory: z.object({ done: z.number(), required: z.number() }).nullish(),
        practice: z.object({
            done: z.number(),
            required: z.number(),
        }),
    }),
});
const myCoursesSchema = z.array(myCourseSchema);

export type MyCourse = z.infer<typeof myCourseSchema>;

export function fetchMyCourses(): Promise<MyCourse[]> {
    return fetchValidated(myCoursesSchema, '/api/v1/schools/my-courses/');
}

const progressPartSchema = z.object({
    done: z.number(),
    required: z.number(),
});

// Overview subset of GET /api/v1/schools/my-courses/{uuid}/ (same
// CourseEnrollmentSerializer, camelCase). Covers only the "Przegląd" tab the
// mobile course-detail screen renders; Zod strips lessons/exams/chat/proposals.
// ponytail: overview-only subset now; widen per tab (lessons/exams/messages)
// as those PRs land. libs/shared extraction stays deferred - the web schema is
// entangled with web-only transforms (createRawSchema/dateTimeSchema/exam+lesson
// sub-schemas) and mobile needs a differently-validated subset, so there is no
// 1:1 shape to dedup yet.
const myCourseDetailSchema = z.object({
    uuid: z.string(),
    chatUnreadCount: z.coerce.number().int().default(0),
    category: z.string().min(1),
    courseLabel: z.string().optional(),
    status: courseStatusSchema,
    startedAt: z.string(),
    nextLessonAt: z.string().nullable(),
    school: z.object({
        name: z.string().min(1),
        city: z.string().min(1),
        phone: z.string().optional(),
        email: z.string().optional(),
    }),
    instructor: z.object({
        name: z.string().min(1),
        phone: z.string().nullable().optional(),
        assigned: z.boolean().default(false),
    }),
    progress: z.object({
        theory: progressPartSchema,
        firstAid: progressPartSchema,
        practice: progressPartSchema,
    }),
    payment: z
        .object({
            status: z.enum([
                'SUCCEEDED',
                'PARTIALLY_REFUNDED',
                'REFUNDED',
                'FAILED',
            ]),
            amount: z.number(),
            refundedAmount: z.number().int().min(0),
        })
        .nullable(),
});

export type MyCourseDetail = z.infer<typeof myCourseDetailSchema>;

export function fetchMyCourse(uuid: string): Promise<MyCourseDetail> {
    return fetchValidated(
        myCourseDetailSchema,
        `/api/v1/schools/my-courses/${uuid}/`,
    );
}

const examStatusSchema = z.enum(['SCHEDULED', 'PASSED', 'FAILED', 'CANCELLED']);
export type CourseExamStatus = z.infer<typeof examStatusSchema>;

// Subset of GET /api/v1/schools/my-courses/{uuid}/exams/, which answers with a
// bare array - the school panel's list is the one that wraps items in
// { items, ...counts }. Reading it as the wrapped shape put this screen in a
// permanent error state, which no test caught because the schema was only ever
// fed the panel's payload.
const courseExamSchema = z.object({
    uuid: z.string(),
    examKind: z.enum(['INTERNAL', 'STATE']),
    examType: z.enum(['THEORY', 'PRACTICAL']),
    label: z.string(),
    status: examStatusSchema,
    scheduledAt: z.string().nullable(),
    theoryPoints: z.number().nullable(),
    practicePassed: z.boolean().nullable(),
    resultNote: z.string(),
});
const courseExamsResponseSchema = z.array(courseExamSchema);

export type CourseExam = z.infer<typeof courseExamSchema>;

const examsUrl = (courseUuid: string) =>
    `/api/v1/schools/my-courses/${courseUuid}/exams/`;

export function fetchCourseExams(uuid: string): Promise<CourseExam[]> {
    return apiFetch(examsUrl(uuid)).then((data) =>
        courseExamsResponseSchema.parse(data),
    );
}

/**
 * Books the learner's own WORD date (L26-EGZ-01).
 *
 * Only the state exam and only the date: an internal exam is the school's
 * assessment, and the practical WORD result comes from the register. The backend
 * refuses both, so the payload builder never offers them.
 */
export function createStateExam(
    courseUuid: string,
    payload: StateExamPayload,
): Promise<unknown> {
    return apiFetch(examsUrl(courseUuid), { method: 'POST', body: payload });
}

export function updateStateExam(
    courseUuid: string,
    examUuid: string,
    payload: StateExamPayload,
): Promise<unknown> {
    return apiFetch(`${examsUrl(courseUuid)}${examUuid}/`, {
        method: 'PATCH',
        body: payload,
    });
}

// The backend already picks a semantic tone per calendar event, so we validate
// the allowed set and render it (no re-deriving colors on the client).
const lessonToneSchema = z.enum([
    'primary',
    'secondary',
    'success',
    'warning',
    'destructive',
    'muted',
    'info',
]);
export type LessonTone = z.infer<typeof lessonToneSchema>;

// Read-only subset of the calendar/range event feed. Only lesson metadata the
// agenda renders; the bookable-slot / reservation fields are dropped (booking
// is a separate, deferred flow). ponytail: read-only agenda now.
const calendarEventSchema = z.object({
    type: z.enum(['lesson', 'bookable_slot']),
    uuid: z.string(),
    date: z.string(),
    startTime: z.string(),
    endTime: z.string(),
    title: z.string(),
    subtitle: z.string(),
    // Domain status ('completed', 'scheduled', ...). Counting a month reads
    // this rather than the tone: cancelled and expired share a muted colour,
    // and a lesson that never happened must not be counted as one that did.
    status: z.string(),
    statusLabel: z.string(),
    tone: lessonToneSchema,
    note: z.string(),
    instructorName: z.string(),
    vehicleName: z.string().optional(),
    // Set by the backend only while the proposal is still answerable, so the
    // client never re-derives "may I confirm this" from the status and a clock.
    proposalActionable: z.boolean().default(false),
});
const calendarRangeSchema = z.object({
    // How many hours before the start the school stops allowing free changes.
    // The learner needs it before confirming a cancellation, not after: inside
    // this window the practice hours are forfeited.
    cancellationPolicyHours: z.number().int().default(0),
    events: z.array(calendarEventSchema),
});

export type CourseLesson = z.infer<typeof calendarEventSchema>;
export type CourseCalendar = {
    cancellationPolicyHours: number;
    lessons: CourseLesson[];
};

// Lessons in one date range ('YYYY-MM-DD', at most 31 days - the endpoint caps
// it, which is exactly one calendar month). Bookable slots come back in the same
// payload and are filtered out here; reserving one is its own screen.
//
// Returns null only on a genuine access problem (403/404) or an invalid date
// range (400). A course without a course-level assigned instructor still
// returns 200 with the learner's own lessons (QA-WEB-006): only new bookable
// slots are absent, so this never masks a lesson the learner already has.
export async function fetchCourseLessons(
    uuid: string,
    dateFrom: string,
    dateTo: string,
): Promise<CourseCalendar | null> {
    const query = new URLSearchParams({ dateFrom, dateTo }).toString();

    try {
        const data = await apiFetch(
            `/api/v1/schools/my-courses/${uuid}/calendar/range/?${query}`,
        );
        const range = calendarRangeSchema.parse(data);
        return {
            cancellationPolicyHours: range.cancellationPolicyHours,
            lessons: range.events.filter((event) => event.type === 'lesson'),
        };
    } catch (error) {
        if (
            error instanceof ApiError &&
            (error.status === 400 ||
                error.status === 403 ||
                error.status === 404)
        ) {
            return null;
        }
        throw error;
    }
}

// Read subset of GET /api/v1/schools/my-courses/{uuid}/chat/. School and course
// labels stay stripped - the screen already knows which course it opened from -
// but the unread count is kept: it is what the badge elsewhere is counting
// down, and reading it from the same payload keeps the two in step.
const chatMessageSchema = z.object({
    uuid: z.string(),
    body: z.string(),
    senderName: z.string(),
    senderRole: z.enum(['student', 'staff']),
    isOwn: z.boolean(),
    createdAt: z.string(),
});
const chatPayloadSchema = z.object({
    messages: z.array(chatMessageSchema),
    canSend: z.boolean(),
    unreadCount: z.coerce.number().int().default(0),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;
export type CourseChat = z.infer<typeof chatPayloadSchema>;

export function fetchCourseChat(uuid: string): Promise<CourseChat> {
    return fetchValidated(
        chatPayloadSchema,
        `/api/v1/schools/my-courses/${uuid}/chat/`,
    );
}

export function sendCourseChatMessage(
    uuid: string,
    body: string,
): Promise<void> {
    return apiFetch(`/api/v1/schools/my-courses/${uuid}/chat/messages/`, {
        method: 'POST',
        body: { body },
    }).then(() => undefined);
}

// Best-effort: clear the unread badge once the thread is opened.
export function markCourseChatRead(uuid: string): Promise<void> {
    return apiFetch(`/api/v1/schools/my-courses/${uuid}/chat/read/`, {
        method: 'POST',
    })
        .then(() => undefined)
        .catch(() => undefined);
}
