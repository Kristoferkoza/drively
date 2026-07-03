import { createMutationAction, revalidatePaths } from '@/lib/actions';

import {
    createJobAlertService,
    deleteJobAlertService,
    updateJobAlertService,
} from '../api';
import type {
    DriverZoneJobAlert,
    JobAlertFormData,
    JobAlertFormField,
    JobAlertFormState,
} from '../schemas';
import { getDriverZoneErrorFormState } from './errorState';
import { getJobAlertFormInput } from './parsers';
import { getJobAlertRevalidationPaths } from './revalidationPaths';

const INVALID_JOB_ALERT_DATA_MESSAGE = 'Nieprawidłowe dane alertu ofert pracy.';
const UNEXPECTED_JOB_ALERT_ERROR_MESSAGE =
    'Nie udało się zapisać alertu ofert pracy.';

const JOB_ALERT_FIELD_MAP: Partial<Record<string, JobAlertFormField>> = {
    name: 'name',
    city: 'city',
    licenseCategory: 'licenseCategory',
    jobOfferType: 'jobOfferType',
    jobContractType: 'jobContractType',
    jobWorkMode: 'jobWorkMode',
    jobExperienceLevel: 'jobExperienceLevel',
};

const createJobAlertMutation = createMutationAction<
    JobAlertFormData,
    DriverZoneJobAlert,
    JobAlertFormState
>({
    parse: getJobAlertFormInput,
    mutate: createJobAlertService,
    revalidate: () => getJobAlertRevalidationPaths(),
    success: () => ({
        success: true,
        message: 'Alert ofert pracy został utworzony.',
    }),
    catchError: ({ error }) =>
        getDriverZoneErrorFormState(
            error,
            UNEXPECTED_JOB_ALERT_ERROR_MESSAGE,
            JOB_ALERT_FIELD_MAP,
        ),
    invalidMessage: INVALID_JOB_ALERT_DATA_MESSAGE,
    errorMessage: UNEXPECTED_JOB_ALERT_ERROR_MESSAGE,
    logLabel: 'createJobAlert',
});

export const createJobAlert = async (
    previousState: JobAlertFormState,
    formData: FormData,
): Promise<JobAlertFormState> => {
    return await createJobAlertMutation(previousState, formData);
};

export const toggleJobAlert = async (
    alertUuid: string,
    isActive: boolean,
    _formData?: FormData,
): Promise<void> => {
    await updateJobAlertService(alertUuid, { isActive });
    revalidatePaths(getJobAlertRevalidationPaths());
};

export const deleteJobAlert = async (
    alertUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await deleteJobAlertService(alertUuid);
    revalidatePaths(getJobAlertRevalidationPaths());
};
