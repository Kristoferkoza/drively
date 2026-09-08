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

const tasksPath = (schoolUuid: string) =>
    `/api/v1/schools/memberships/${schoolUuid}/office-tasks/`;

const listPath = (schoolUuid: string, includeDone: boolean) =>
    `${tasksPath(schoolUuid)}${includeDone ? '?zrobione=1' : ''}`;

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
 * Write a new task down (QA-MOBILE-017).
 *
 * The backend answers with the whole open-task list, same as toggling one, so
 * the caller can drop the new row straight into the screen without guessing
 * where the server sorted it.
 */
export function createOfficeTask(
    schoolUuid: string,
    input: {
        title: string;
        note?: string;
        dueOn?: string | null;
        branchUuid?: string | null;
    },
): Promise<OfficeTaskList> {
    return apiFetch(tasksPath(schoolUuid), {
        method: 'POST',
        body: {
            title: input.title,
            note: input.note ?? '',
            dueOn: input.dueOn ?? null,
            // QA-44: null when the office has one branch, in which case the
            // backend files the task itself; a uuid when it had to choose.
            branchUuid: input.branchUuid ?? null,
        },
    }).then((payload) => officeTaskListSchema.parse(payload));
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
    return apiFetch(`${tasksPath(schoolUuid)}${taskUuid}/`, {
        method: 'PATCH',
        body: { done },
    }).then((payload) => officeTaskListSchema.parse(payload));
}
