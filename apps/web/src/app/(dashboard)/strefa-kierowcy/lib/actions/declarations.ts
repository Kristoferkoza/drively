'use server';

import { createMutationAction, runMutationAction } from '@/lib/actions';
import { getStringValue } from '@/lib/forms/form-data';
import { driverZoneRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import {
    deleteLearnerDeclarationService,
    saveLearnerDeclarationService,
} from '../api';
import { learnerDeclarationKindSchema } from '../schemas';

const hubPath = () => [driverZoneRoutes.hub.format()];

/** Writes to its own model, nowhere near readiness: the school keeps the pen on the exam gate. */
export const saveLearnerDeclarationAction = createMutationAction({
    logLabel: 'saveLearnerDeclarationAction',
    parse: (formData) => {
        const kind = learnerDeclarationKindSchema.safeParse(
            formData.get('kind'),
        );
        const happenedOn = getStringValue(formData, 'happenedOn');

        if (!kind.success || !happenedOn) {
            return { success: false, message: 'Wybierz krok i podaj datę.' };
        }

        return {
            success: true,
            data: {
                kind: kind.data,
                happenedOn,
                note: getStringValue(formData, 'note'),
            },
        };
    },
    mutate: (input) => saveLearnerDeclarationService(input),
    isSuccess: () => true,
    revalidate: hubPath,
    success: () => ({ success: true, message: 'Zapisano Twoją notatkę.' }),
    errorMessage: 'Nie udało się zapisać notatki.',
});

export const deleteLearnerDeclarationAction = async (
    declarationUuid: string,
): Promise<FormState> =>
    runMutationAction({
        logLabel: 'deleteLearnerDeclarationAction',
        mutate: () => deleteLearnerDeclarationService(declarationUuid),
        isSuccess: () => true,
        revalidate: hubPath,
        success: () => ({ success: true, message: 'Notatka usunięta.' }),
        errorMessage: 'Nie udało się usunąć notatki.',
    });
