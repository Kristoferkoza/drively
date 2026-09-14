import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

// The one queue in the school where waiting costs a customer rather than a
// complaint: somebody asked a question, and until the school answers it they
// are asking three other schools the same thing.
const studentLeadStatusSchema = z.enum(['NEW', 'CONTACTED', 'CLOSED']);

export type StudentLeadStatus = z.infer<typeof studentLeadStatusSchema>;

export const studentLeadSchema = z.object({
    uuid: z.string(),
    name: z.string(),
    phone: z.string().default(''),
    email: z.string().default(''),
    category: z.string().default(''),
    message: z.string().default(''),
    status: studentLeadStatusSchema,
    statusLabel: z.string(),
    createdAt: z.string(),
    handledAt: z.string().nullable(),
    handledByName: z.string().default(''),
    // Empty for a plain question; set when somebody is queueing for one offer.
    // The difference has to be visible rather than guessed from the message.
    offerName: z.string().default(''),
    isWaitingForSeat: z.boolean(),
});

export type StudentLead = z.infer<typeof studentLeadSchema>;

const studentLeadListSchema = z.object({
    leads: z.array(studentLeadSchema),
    newCount: z.number().int(),
    waitingCount: z.number().int(),
});

export type StudentLeadList = z.infer<typeof studentLeadListSchema>;

const listPath = (schoolUuid: string, includeClosed: boolean) =>
    `/api/v1/schools/memberships/${schoolUuid}/student-leads/${
        includeClosed ? '?includeClosed=1' : ''
    }`;

export function fetchStudentLeads(
    schoolUuid: string,
    includeClosed = false,
): Promise<StudentLeadList> {
    return fetchValidated(
        studentLeadListSchema,
        listPath(schoolUuid, includeClosed),
    );
}

// Answers with the whole list and both counters, like the office tasks do, so
// the screen never keeps a number the server does not have.
export function setStudentLeadStatus(
    schoolUuid: string,
    leadUuid: string,
    status: StudentLeadStatus,
): Promise<StudentLeadList> {
    return apiFetch(
        `/api/v1/schools/memberships/${schoolUuid}/student-leads/${leadUuid}/`,
        { method: 'PATCH', body: { status } },
    ).then((payload) => studentLeadListSchema.parse(payload));
}
