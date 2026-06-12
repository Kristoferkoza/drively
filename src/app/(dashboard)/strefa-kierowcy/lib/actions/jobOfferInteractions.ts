'use server';

import { revalidatePaths } from '@/lib/actions';

import { removeSavedJobOfferService, saveJobOfferService } from '../api';
import { getJobOfferSaveRevalidationPaths } from './revalidationPaths';

export const saveJobOffer = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await saveJobOfferService(postUuid);
    revalidatePaths(getJobOfferSaveRevalidationPaths(postUuid));
};

export const removeSavedJobOffer = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await removeSavedJobOfferService(postUuid);
    revalidatePaths(getJobOfferSaveRevalidationPaths(postUuid));
};
