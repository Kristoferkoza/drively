import { revalidatePaths } from '@/lib/actions';
import { getStringValue } from '@/lib/forms/formData';

import {
    createJobAlertService,
    deleteJobAlertService,
    updateJobAlertService,
    type DriverZoneJobAlertInput,
} from '../api';
import { getJobAlertRevalidationPaths } from './revalidationPaths';

const getJobAlertInput = (formData: FormData): DriverZoneJobAlertInput => ({
    name: getStringValue(formData, 'name'),
    city: getStringValue(formData, 'city'),
    licenseCategory: getStringValue(formData, 'licenseCategory'),
    jobOfferType: getStringValue(formData, 'jobOfferType'),
    jobContractType: getStringValue(formData, 'jobContractType'),
    jobWorkMode: getStringValue(formData, 'jobWorkMode'),
    jobExperienceLevel: getStringValue(formData, 'jobExperienceLevel'),
});

export const createJobAlert = async (formData: FormData): Promise<void> => {
    await createJobAlertService(getJobAlertInput(formData));
    revalidatePaths(getJobAlertRevalidationPaths());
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
