import 'server-only';

import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import {
    rawInternalExamSheetSchema,
    type InternalExamSheet,
} from '../exam-sheet-schemas';

// The sheet's own signature endpoint: the examiner's, confirmed in person by staff.
export const signSchoolInternalExamSheet = async (
    schoolSlug: string,
    courseUuid: string,
    examUuid: string,
): Promise<MutationResult<'sheet', InternalExamSheet>> => {
    const response = await api.post(
        schoolsApiPaths.membershipInternalExamSheet.format({
            schoolSlug,
            courseUuid,
            examUuid,
        }),
    );

    return readMutation(response, {
        key: 'sheet',
        parse: (raw) => rawInternalExamSheetSchema.parse(raw),
        fallbackMessage: 'Nie udało się podpisać arkusza jako egzaminator.',
        failureCode: 'INTERNAL_EXAM_SHEET_SIGN_FAILED',
    });
};
