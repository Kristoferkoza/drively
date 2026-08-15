'use server';

import { revalidatePaths } from '@/lib/actions';

import {
    completeMaterialService,
    removeCompletedMaterialService,
    removeSavedMaterialService,
    saveMaterialService,
} from '../api';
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
