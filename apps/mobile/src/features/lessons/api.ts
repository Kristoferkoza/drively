import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

// One school lesson read through GET .../lessons/{uuid}/ (backend
// DrivingLessonSerializer). The serializer carries 40+ fields; this schema
// keeps what the instructor's lesson screen shows. Unknown keys are dropped by
// Zod, so the payload can grow without touching mobile.
//
// Scoping is the backend's: a member who only teaches reads their own lessons
// and gets 404 for a colleague's, because this payload carries student PII.
export const schoolLessonSchema = z.object({
    uuid: z.string(),
    status: z.string(),
    date: z.string(), // 'YYYY-MM-DD'
    startTime: z.string(), // 'HH:MM:SS'
    endTime: z.string(),
    studentName: z.string(),
    studentEmail: z.string(),
    studentPhone: z.string(),
    instructorName: z.string(),
    vehicleName: z.string(),
    category: z.string(),
    topicLabel: z.string(),
    practiceUnits: z.number(),
    startLocation: z.string(),
    startLocationNote: z.string(),
    // 'course_enrollment' | 'driving_hour_balance'. Kept as a plain string so a
    // new source degrades to the course label instead of failing validation.
    sourceType: z.string(),
    serviceName: z.string(),
    cancellationReason: z.string(),
    completionNote: z.string(),
    completedByName: z.string(),
    completedAt: z.string().nullable(),
    noShowNote: z.string(),
    noShowMarkedByName: z.string(),
    noShowMarkedAt: z.string().nullable(),
    // The backend decides which actions this membership has on THIS lesson
    // (whoever taught it may close it, anyone else needs canManageLessons). The
    // client only names them; rescheduling and cancelling stay in the panel, so
    // their flags are deliberately not read here.
    canComplete: z.boolean(),
    canMarkNoShow: z.boolean(),
});

export type SchoolLesson = z.infer<typeof schoolLessonSchema>;

export function fetchSchoolLesson(
    schoolUuid: string,
    lessonUuid: string,
): Promise<SchoolLesson> {
    return fetchValidated(
        schoolLessonSchema,
        `/api/v1/schools/memberships/${schoolUuid}/lessons/${lessonUuid}/`,
    );
}

// Both closing calls answer with the updated lesson, so the screen re-renders
// from the server's own view of the status instead of guessing it.
export function completeSchoolLesson(
    schoolUuid: string,
    lessonUuid: string,
    completionNote: string,
): Promise<SchoolLesson> {
    return fetchValidated(
        schoolLessonSchema,
        `/api/v1/schools/memberships/${schoolUuid}/lessons/${lessonUuid}/complete/`,
        { method: 'POST', body: { completionNote } },
    );
}

export function markSchoolLessonNoShow(
    schoolUuid: string,
    lessonUuid: string,
    note: string,
): Promise<SchoolLesson> {
    return fetchValidated(
        schoolLessonSchema,
        `/api/v1/schools/memberships/${schoolUuid}/lessons/${lessonUuid}/no-show/`,
        { method: 'POST', body: { note } },
    );
}
