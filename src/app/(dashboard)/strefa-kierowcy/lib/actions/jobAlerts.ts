'use server';

import { revalidatePaths } from '@/lib/actions';

import {
    createJobAlertService,
    deleteJobAlertService,
    updateJobAlertService,
    type DriverZoneJobAlertInput,
} from '../api';
import { getJobAlertRevalidationPaths } from './revalidationPaths';

const getStringValue = (formData: FormData, key: string): string => {
    const value = formData.get(key);
    return typeof value === 'string' ? value.trim() : '';
};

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
