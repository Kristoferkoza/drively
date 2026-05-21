'use server';

import { revalidatePath } from 'next/cache';

import { api } from '@/server';
import type { FormState } from '@/types/formState';

const revalidateLessonPages = (schoolUuid: string) => {
    revalidatePath('/moje-kursy');
    revalidatePath(`/szkoly/${schoolUuid}`);
    revalidatePath(`/szkoly/${schoolUuid}/lekcje/nadchodzace`);
    revalidatePath(`/szkoly/${schoolUuid}/lekcje/przeszle`);
};

export const completeLessonAction = async (
    schoolUuid: string,
    lessonUuid: string,
): Promise<FormState> => {
    try {
        const response = await api.post(
            `/api/v1/schools/memberships/${schoolUuid}/lessons/${lessonUuid}/complete/`,
        );

        if (!response.ok) {
            return {
                success: false,
                message: 'Nie udało się oznaczyć lekcji jako zakończonej.',
            };
        }

        revalidateLessonPages(schoolUuid);

        return {
            success: true,
            message: 'Lekcja została oznaczona jako zakończona.',
        };
    } catch (error) {
        console.error('[completeLessonAction] API error:', error);
        return {
            success: false,
            message: 'Nie udało się oznaczyć lekcji jako zakończonej.',
        };
    }
};
