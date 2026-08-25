import 'server-only';

import {
    parseApiMutationResponse,
    type ApiMutationResult,
} from '@/lib/api-errors';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    rawInternalExamSheetSchema,
    type InternalExamSheet,
} from '../exam-sheet-schemas';

type InternalExamSheetSignature = 'examiner' | 'student';

// L26-EGZ-02: the sheet's own signature endpoint (QA-WEB-062 gave it its
// first caller). Either signer is a staff member confirming the signature in
// person, so both branches call the same membership-scoped POST.
export const signSchoolInternalExamSheet = async (
    schoolSlug: string,
    courseUuid: string,
    examUuid: string,
    signature: InternalExamSheetSignature,
): Promise<ApiMutationResult<InternalExamSheet>> => {
    const response = await api.post(
        schoolsApiPaths.membershipInternalExamSheet.format({
            schoolSlug,
            courseUuid,
            examUuid,
        }),
        { signature },
    );

    return parseApiMutationResponse(
        response,
        (raw) => rawInternalExamSheetSchema.parse(raw),
        signature === 'student'
            ? 'Nie udało się potwierdzić podpisu kursanta.'
            : 'Nie udało się podpisać arkusza jako egzaminator.',
    );
};
