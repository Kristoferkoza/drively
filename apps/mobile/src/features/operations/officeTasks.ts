import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

/**
 * Manual office work (L26-MOB-C02 slice 1/3).
 *
 * The one list in the school that nothing else generates: somebody wrote each
 * of these down because it had to be remembered. Overdue is the backend's
 * answer, not a date comparison done here, so the phone and the panel cannot
 * disagree about what is late.
 */
export const officeTaskSchema = z.object({
    uuid: z.string(),
    title: z.string(),
    note: z.string().default(''),
    dueOn: z.string().nullable(),
    status: z.string(),
    isOverdue: z.boolean(),
    assigneeName: z.string().default(''),
    studentName: z.string().default(''),
    completedAt: z.string().nullable(),
});

export type OfficeTask = z.infer<typeof officeTaskSchema>;

const officeTaskListSchema = z.object({
    tasks: z.array(officeTaskSchema),
    openCount: z.number().int(),
    overdueCount: z.number().int(),
});

export type OfficeTaskList = z.infer<typeof officeTaskListSchema>;

const listPath = (schoolUuid: string, includeDone: boolean) =>
    `/api/v1/schools/memberships/${schoolUuid}/office-tasks/${
        includeDone ? '?zrobione=1' : ''
    }`;

export function fetchOfficeTasks(
    schoolUuid: string,
    includeDone = false,
): Promise<OfficeTaskList> {
    return fetchValidated(
        officeTaskListSchema,
        listPath(schoolUuid, includeDone),
    );
}

/**
 * Close or reopen one task.
 *
 * The backend answers with the whole list, not with the changed row, so the
 * screen redraws from the server's count rather than adding and subtracting on
 * its own. Two people clearing the same queue on two phones stay honest.
 */
export function setOfficeTaskDone(
    schoolUuid: string,
    taskUuid: string,
    done: boolean,
): Promise<OfficeTaskList> {
    return apiFetch(
        `/api/v1/schools/memberships/${schoolUuid}/office-tasks/${taskUuid}/`,
        { method: 'PATCH', body: { done } },
    ).then((payload) => officeTaskListSchema.parse(payload));
}
