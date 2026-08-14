import { api, queryRequired } from '@/server';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

import {
    learnerDeclarationSchema,
    learnerDeclarationsResponseSchema,
    type LearnerDeclaration,
    type LearnerDeclarationKind,
} from '../schemas/declarations';
import { ensureDriverZoneMutationResponse } from './errors';

export const getLearnerDeclarations = async (): Promise<LearnerDeclaration[]> =>
    queryRequired(
        driverZoneApiPaths.declarations.format(),
        learnerDeclarationsResponseSchema,
        { select: (response) => response.items },
    );

export const saveLearnerDeclarationService = async (input: {
    kind: LearnerDeclarationKind;
    happenedOn: string;
    note: string;
}): Promise<LearnerDeclaration> => {
    const response = await api.post(
        driverZoneApiPaths.declarations.format(),
        input,
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się zapisać Twojej notatki.',
    );

    return learnerDeclarationSchema.parse(await response.json());
};

export const deleteLearnerDeclarationService = async (
    declarationUuid: string,
): Promise<void> => {
    const response = await api.del(
        driverZoneApiPaths.declarationDetail.format({ declarationUuid }),
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się usunąć Twojej notatki.',
    );
};
