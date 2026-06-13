import {
    createMutationAction,
    getApiErrorMessage,
    revalidatePaths,
} from '@/lib/actions';
import { driverZoneRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import {
    renewJobOfferService,
    submitEducationalMaterialService,
    submitJobOfferService,
} from '../api';
import type {
    EducationalMaterialSubmissionFormData,
    JobOfferSubmissionFormData,
} from '../schemas';
import {
    getEducationalMaterialSubmissionInput,
    getJobOfferSubmissionInput,
} from './parsers';
import { getJobOfferRenewalRevalidationPaths } from './revalidationPaths';

const INVALID_MATERIAL_DATA_MESSAGE =
    'Nieprawidłowe dane zgłoszenia materiału.';
const UNEXPECTED_MATERIAL_ERROR_MESSAGE =
    'Nie udało się wysłać zgłoszenia materiału.';
const INVALID_JOB_OFFER_DATA_MESSAGE =
    'Nieprawidłowe dane zgłoszenia oferty pracy.';
const UNEXPECTED_JOB_OFFER_ERROR_MESSAGE =
    'Nie udało się wysłać zgłoszenia oferty pracy.';

const submitEducationalMaterialMutation = createMutationAction<
    EducationalMaterialSubmissionFormData,
    Awaited<ReturnType<typeof submitEducationalMaterialService>>,
    FormState
>({
    parse: getEducationalMaterialSubmissionInput,
    mutate: submitEducationalMaterialService,
    revalidate: () => [
        driverZoneRoutes.hub.format(),
        driverZoneRoutes.educationalMaterials.format(),
    ],
    success: () => ({
        success: true,
        message: 'Materiał został wysłany do weryfikacji.',
        description:
            'Po akceptacji przez administrację pojawi się w Strefie kierowcy.',
    }),
    catchError: async ({ error }) => {
        if (error instanceof Response) {
            return {
                success: false,
                message: await getApiErrorMessage(
                    error,
                    UNEXPECTED_MATERIAL_ERROR_MESSAGE,
                ),
            };
        }

        return { success: false, message: UNEXPECTED_MATERIAL_ERROR_MESSAGE };
    },
    invalidMessage: INVALID_MATERIAL_DATA_MESSAGE,
    errorMessage: UNEXPECTED_MATERIAL_ERROR_MESSAGE,
    logLabel: 'submitEducationalMaterial',
});

const submitJobOfferMutation = createMutationAction<
    JobOfferSubmissionFormData,
    Awaited<ReturnType<typeof submitJobOfferService>>,
    FormState
>({
    parse: getJobOfferSubmissionInput,
    mutate: submitJobOfferService,
    revalidate: () => [
        driverZoneRoutes.hub.format(),
        driverZoneRoutes.jobOffers.format(),
    ],
    success: () => ({
        success: true,
        message: 'Oferta pracy została wysłana do weryfikacji.',
        description:
            'Po akceptacji przez administrację pojawi się w Strefie kierowcy.',
    }),
    catchError: async ({ error }) => {
        if (error instanceof Response) {
            return {
                success: false,
                message: await getApiErrorMessage(
                    error,
                    UNEXPECTED_JOB_OFFER_ERROR_MESSAGE,
                ),
            };
        }

        return { success: false, message: UNEXPECTED_JOB_OFFER_ERROR_MESSAGE };
    },
    invalidMessage: INVALID_JOB_OFFER_DATA_MESSAGE,
    errorMessage: UNEXPECTED_JOB_OFFER_ERROR_MESSAGE,
    logLabel: 'submitJobOffer',
});

export const submitEducationalMaterial = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => {
    return await submitEducationalMaterialMutation(previousState, formData);
};

export const submitJobOffer = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => {
    return await submitJobOfferMutation(previousState, formData);
};

export const renewJobOffer = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await renewJobOfferService(postUuid);
    revalidatePaths(getJobOfferRenewalRevalidationPaths(postUuid));
};
