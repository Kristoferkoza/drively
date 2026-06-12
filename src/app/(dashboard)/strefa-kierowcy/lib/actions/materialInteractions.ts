'use server';

import { revalidatePaths } from '@/lib/actions';

import {
    completeMaterialService,
    rateMaterialService,
    removeCompletedMaterialService,
    removeMaterialRatingService,
    removeSavedMaterialService,
    saveMaterialService,
} from '../api';
import { getMaterialRatingInput } from './parsers';
import { getMaterialProgressRevalidationPaths } from './revalidationPaths';

export const saveMaterial = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await saveMaterialService(postUuid);
    revalidatePaths(getMaterialProgressRevalidationPaths(postUuid));
};

export const removeSavedMaterial = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await removeSavedMaterialService(postUuid);
    revalidatePaths(getMaterialProgressRevalidationPaths(postUuid));
};

export const completeMaterial = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await completeMaterialService(postUuid);
    revalidatePaths(getMaterialProgressRevalidationPaths(postUuid));
};

export const removeCompletedMaterial = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await removeCompletedMaterialService(postUuid);
    revalidatePaths(getMaterialProgressRevalidationPaths(postUuid));
};

export const rateMaterial = async (
    postUuid: string,
    formData: FormData,
): Promise<void> => {
    const parsed = getMaterialRatingInput(formData);
    if (!parsed.success) return;

    await rateMaterialService(postUuid, parsed.data);
    revalidatePaths(getMaterialProgressRevalidationPaths(postUuid));
};

export const removeMaterialRating = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await removeMaterialRatingService(postUuid);
    revalidatePaths(getMaterialProgressRevalidationPaths(postUuid));
};
