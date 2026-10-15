import { z } from 'zod';

import { paginatedSchema } from '@/lib/pagination';
import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// Group theory classes and their attendance sheet. The class
// carries what art. 27 ust. 1 pkt 2a expects of a schedule, date, place and
// start/end hours, so the same record answers both the panel.
const theorySessionSchema = z.object({
    uuid: z.string(),
    topic: z.string(),
    location: z.string(),
    startsAt: dateTimeSchema,
    endsAt: dateTimeSchema,
    notes: z.string(),
    instructor: z.object({ uuid: z.string(), name: z.string() }).nullable(),
    branchName: z.string(),
    presentCount: z.number(),
    markedCount: z.number(),
    // The backend's gate for the sheet: attendance is taken from the class's start.
    attendanceOpen: z.boolean(),
});

const theorySessionListResponseSchema = paginatedSchema(
    theorySessionSchema,
).extend({
    scopedToOwnSessions: z.boolean(),
});

const theoryAttendanceEntrySchema = z.object({
    enrollmentUuid: z.string(),
    fullName: z.string(),
    status: z.string(),
    note: z.string(),
});

const theoryAttendanceCandidateSchema = z.object({
    enrollmentUuid: z.string(),
    fullName: z.string(),
    category: z.string(),
});

const theorySessionDetailSchema = z.object({
    session: theorySessionSchema,
    attendance: z.array(theoryAttendanceEntrySchema),
    candidates: z.array(theoryAttendanceCandidateSchema),
    canManage: z.boolean(),
});

const theoryInstructorOptionSchema = z.object({
    uuid: z.string(),
    name: z.string(),
});

const theoryInstructorOptionsResponseSchema = z.array(
    theoryInstructorOptionSchema,
);

export const rawTheorySessionListResponseSchema = createRawSchema(
    theorySessionListResponseSchema,
);
export const rawTheorySessionDetailSchema = createRawSchema(
    theorySessionDetailSchema,
);
export const rawTheoryInstructorOptionsResponseSchema = createRawSchema(
    theoryInstructorOptionsResponseSchema,
);

export type TheorySession = z.infer<typeof theorySessionSchema>;
export type TheorySessionListResponse = z.infer<
    typeof theorySessionListResponseSchema
>;
export type TheorySessionDetail = z.infer<typeof theorySessionDetailSchema>;
export type TheoryInstructorOption = z.infer<
    typeof theoryInstructorOptionSchema
>;

export const THEORY_ATTENDANCE_STATUS_LABELS: Record<string, string> = {
    PRESENT: 'Obecny',
    ABSENT: 'Nieobecny',
    EXCUSED: 'Usprawiedliwiony',
};

export const theorySessionFormSchema = z
    .object({
        schoolSlug: z.string().min(1),
        topic: z.string().min(1, 'Podaj temat zajęć.').max(200),
        location: z.string().min(1, 'Podaj miejsce zajęć.').max(200),
        date: z.string().min(1, 'Wybierz dzień zajęć.'),
        startTime: z.string().min(1, 'Podaj godzinę rozpoczęcia.'),
        endTime: z.string().min(1, 'Podaj godzinę zakończenia.'),
        notes: z.string().max(2000).optional(),
        instructorUuid: z.uuid().or(z.literal('')).optional(),
        // Empty unless the office has several branches to choose
        // between; the form requires it then, the API refuses one out of reach.
        branchUuid: z.uuid().or(z.literal('')).optional(),
    })
    .refine((value) => value.endTime > value.startTime, {
        path: ['endTime'],
        message: 'Zajęcia muszą kończyć się po godzinie rozpoczęcia.',
    });

export type TheorySessionFormInput = z.infer<typeof theorySessionFormSchema>;
