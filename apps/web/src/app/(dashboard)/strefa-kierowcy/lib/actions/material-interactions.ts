'use server';

import { revalidatePaths } from '@/lib/actions';

import {
    completeMaterialService,
    removeCompletedMaterialService,
    removeSavedMaterialService,
    saveMaterialService,
} from '../api';
import { getMaterialProgressRevalidationPaths } from './revalidation-paths';

// The four below answer with nothing: the button is optimistic and the list
// re-reads, so there is no state for the mutation helper to return. They do
// share its `revalidatePaths`.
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
