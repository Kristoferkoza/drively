import 'server-only';

import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import {
    rawInternalExamSheetSchema,
    type InternalExamSheet,
} from '../exam-sheet-schemas';

type InternalExamSheetSignature = 'examiner' | 'student';

// The sheet's own signature endpoint. Either signer is a staff member confirming
// the signature in person, so both branches call the same membership-scoped POST.
export const signSchoolInternalExamSheet = async (
    schoolSlug: string,
    courseUuid: string,
    examUuid: string,
    signature: InternalExamSheetSignature,
): Promise<MutationResult<'sheet', InternalExamSheet>> => {
    const response = await api.post(
        schoolsApiPaths.membershipInternalExamSheet.format({
            schoolSlug,
            courseUuid,
            examUuid,
        }),
        { signature },
    );

    return readMutation(response, {
        key: 'sheet',
        parse: (raw) => rawInternalExamSheetSchema.parse(raw),
        fallbackMessage:
            signature === 'student'
                ? 'Nie udało się potwierdzić podpisu kursanta.'
                : 'Nie udało się podpisać arkusza jako egzaminator.',
        failureCode: 'INTERNAL_EXAM_SHEET_SIGN_FAILED',
    });
};
