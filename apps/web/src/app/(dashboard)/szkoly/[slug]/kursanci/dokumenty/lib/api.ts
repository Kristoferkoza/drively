import 'server-only';

import { api, queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation, type MutationResult } from '@/server/read-mutation';

import {
    rawSchoolCourseDocumentListResponseSchema,
    rawSchoolCourseDocumentSchema,
    type SchoolCourseDocument,
    type SchoolCourseDocumentListResponse,
    type SchoolCourseDocumentUpdateInput,
} from './schemas';
import type { SchoolDocumentsParams } from './types';

export const getSchoolCourseDocuments = async (
    schoolSlug: string,
    params: SchoolDocumentsParams,
): Promise<SchoolCourseDocumentListResponse> => {
    return queryRequired(
        schoolsApiPaths.membershipDocuments.format({ schoolSlug }),
        rawSchoolCourseDocumentListResponseSchema,
        { params },
    );
};

export const updateSchoolCourseDocumentService = async ({
    schoolSlug,
    documentUuid,
    status,
    documentNumber,
    note,
    expectedUpdatedAt,
}: SchoolCourseDocumentUpdateInput): Promise<
    MutationResult<'document', SchoolCourseDocument>
> => {
    const response = await api.patch(
        schoolsApiPaths.membershipDocument.format({
            schoolSlug,
            documentUuid,
        }),
        { status, documentNumber, note, expectedUpdatedAt },
    );

    return readMutation(response, {
        key: 'document',
        parse: (raw) => rawSchoolCourseDocumentSchema.parse(raw),
        fallbackMessage: 'Nie udało się zaktualizować dokumentu.',
        failureCode: 'SCHOOL_COURSE_DOCUMENT_UPDATE_FAILED',
        refusalStatuses: [400, 403, 404, 409],
    });
};
