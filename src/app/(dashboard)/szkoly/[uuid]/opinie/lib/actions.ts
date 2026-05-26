'use server';

import { revalidatePath } from 'next/cache';

import type { FormState } from '@/types/formState';

import { updateSchoolReviewVisibilityService } from './api';

const revalidateReviewPaths = (schoolUuid: string) => {
    revalidatePath(`/szkoly/${schoolUuid}`);
    revalidatePath(`/szkoly/${schoolUuid}/opinie`);
};

export const updateSchoolReviewVisibility = async (
    schoolUuid: string,
    reviewUuid: string,
    isPublic: boolean,
): Promise<FormState> => {
    if (!schoolUuid || !reviewUuid) {
        return {
            success: false,
            message: 'Brakuje identyfikatora szkoły lub opinii.',
        };
    }

    try {
        const review = await updateSchoolReviewVisibilityService(
            schoolUuid,
            reviewUuid,
            isPublic,
        );

        if (!review) {
            return {
                success: false,
                message: 'Nie masz uprawnień do zarządzania tą opinią.',
            };
        }

        revalidateReviewPaths(schoolUuid);
        return {
            success: true,
            message: isPublic
                ? 'Opinia została opublikowana.'
                : 'Opinia została ukryta.',
        };
    } catch (error) {
        console.error('[updateSchoolReviewVisibility] API error:', error);
        return {
            success: false,
            message: 'Nie udało się zmienić widoczności opinii.',
        };
    }
};
