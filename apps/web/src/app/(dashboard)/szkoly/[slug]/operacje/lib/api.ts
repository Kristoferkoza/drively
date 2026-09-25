import 'server-only';

import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation, type MutationResult } from '@/server/read-mutation';

export const createSchoolOfficeTask = async (
    schoolSlug: string,
    input: {
        title: string;
        note?: string;
        dueOn: string | null;
        branchUuid: string | null;
    },
): Promise<MutationResult<'saved'>> =>
    readMutation(
        await api.post(
            schoolsApiPaths.membershipOfficeTasks.format({ schoolSlug }),
            input,
        ),
        {
            key: 'saved',
            fallbackMessage: 'Nie udało się dodać zadania.',
            failureCode: 'SCHOOL_OFFICE_TASK_CREATE_FAILED',
        },
    );

export const updateSchoolOfficeTaskDone = async (
    schoolSlug: string,
    taskUuid: string,
    done: boolean,
): Promise<MutationResult<'saved'>> =>
    readMutation(
        await api.patch(
            schoolsApiPaths.membershipOfficeTask.format({
                schoolSlug,
                taskUuid,
            }),
            { done },
        ),
        {
            key: 'saved',
            fallbackMessage: 'Nie udało się zapisać zadania.',
            failureCode: 'SCHOOL_OFFICE_TASK_UPDATE_FAILED',
        },
    );

export const updateSchoolStudentLeadStatus = async (
    schoolSlug: string,
    leadUuid: string,
    status: string,
): Promise<MutationResult<'saved'>> =>
    readMutation(
        await api.patch(
            schoolsApiPaths.membershipStudentLead.format({
                schoolSlug,
                leadUuid,
            }),
            { status },
        ),
        {
            key: 'saved',
            fallbackMessage: 'Nie udało się zapisać zapytania.',
            failureCode: 'SCHOOL_STUDENT_LEAD_UPDATE_FAILED',
        },
    );

export const deleteSchoolStudentLead = async (
    schoolSlug: string,
    leadUuid: string,
): Promise<MutationResult<'deleted'>> =>
    readMutation(
        await api.del(
            schoolsApiPaths.membershipStudentLead.format({
                schoolSlug,
                leadUuid,
            }),
        ),
        {
            key: 'deleted',
            fallbackMessage: 'Nie udało się usunąć zapytania.',
            failureCode: 'SCHOOL_STUDENT_LEAD_DELETE_FAILED',
        },
    );
