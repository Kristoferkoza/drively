'use server';

import { revalidatePath } from 'next/cache';

import { driverZoneRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import {
    deleteLearnerDeclarationService,
    saveLearnerDeclarationService,
} from '../api';
import { learnerDeclarationKindSchema } from '../schemas';

/**
 * The learner's own note about a step outside the product.
 *
 * It writes to its own model and nowhere near course readiness: the school
 * keeps the pen on anything the exam gate reads.
 */
export const saveLearnerDeclarationAction = async (
    _previousState: FormState,
    formData: FormData,
): Promise<FormState> => {
    const kind = learnerDeclarationKindSchema.safeParse(formData.get('kind'));
    const happenedOn = String(formData.get('happenedOn') ?? '').trim();

    if (!kind.success || !happenedOn) {
        return { success: false, message: 'Wybierz krok i podaj datę.' };
    }

    try {
        await saveLearnerDeclarationService({
            kind: kind.data,
            happenedOn,
            note: String(formData.get('note') ?? '').trim(),
        });
    } catch (error) {
        console.error('saveLearnerDeclarationAction failed', error);

        return { success: false, message: 'Nie udało się zapisać notatki.' };
    }

    revalidatePath(driverZoneRoutes.hub.format());

    return { success: true, message: 'Zapisano Twoją notatkę.' };
};

export const deleteLearnerDeclarationAction = async (
    declarationUuid: string,
): Promise<FormState> => {
    try {
        await deleteLearnerDeclarationService(declarationUuid);
    } catch (error) {
        console.error('deleteLearnerDeclarationAction failed', error);

        return { success: false, message: 'Nie udało się usunąć notatki.' };
    }

    revalidatePath(driverZoneRoutes.hub.format());

    return { success: true, message: 'Notatka usunięta.' };
};
