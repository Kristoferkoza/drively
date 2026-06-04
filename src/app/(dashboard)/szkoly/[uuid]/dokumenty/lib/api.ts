import 'server-only';

import {
    parseApiMutationResponse,
    type ApiMutationResult,
} from '@/lib/api-errors';
import { api, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    rawSchoolCourseDocumentListResponseSchema,
    rawSchoolCourseDocumentSchema,
    type SchoolCourseDocument,
    type SchoolCourseDocumentListResponse,
    type SchoolCourseDocumentUpdateInput,
} from './schemas';
import type { SchoolDocumentsParams } from './types';

const buildSchoolDocumentsParams = ({
    search,
    category,
    type,
    status,
    limit,
    offset,
}: SchoolDocumentsParams): QueryParams => ({
    search,
    category,
    type,
    status,
    limit,
    offset,
});

export const getSchoolCourseDocuments = async (
    schoolUuid: string,
    params: SchoolDocumentsParams,
): Promise<SchoolCourseDocumentListResponse> => {
    const response = await api.get(
        schoolsApiPaths.membershipDocuments.format({ schoolUuid }),
        buildSchoolDocumentsParams(params),
    );

    if (!response.ok) {
        throw new Error('SCHOOL_DOCUMENTS_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawSchoolCourseDocumentListResponseSchema.parse(raw);
};

type SchoolCourseDocumentMutationResult =
    ApiMutationResult<SchoolCourseDocument>;

const parseDocumentMutationResponse = (
    response: Response,
    fallback: string,
): Promise<SchoolCourseDocumentMutationResult> => {
    return parseApiMutationResponse(
        response,
        (raw) => rawSchoolCourseDocumentSchema.parse(raw),
        fallback,
    );
};

export const updateSchoolCourseDocumentService = async ({
    schoolUuid,
    documentUuid,
    status,
    documentNumber,
    note,
}: SchoolCourseDocumentUpdateInput): Promise<SchoolCourseDocumentMutationResult> => {
    const response = await api.patch(
        schoolsApiPaths.membershipDocument.format({
            schoolUuid,
            documentUuid,
        }),
        { status, documentNumber, note },
    );

    return parseDocumentMutationResponse(
        response,
        'Nie udało się zaktualizować dokumentu.',
    );
};

export const uploadSchoolCourseDocumentFileService = async (
    schoolUuid: string,
    documentUuid: string,
    formData: FormData,
): Promise<SchoolCourseDocumentMutationResult> => {
    const response = await api.postForm(
        schoolsApiPaths.membershipDocumentUpload.format({
            schoolUuid,
            documentUuid,
        }),
        formData,
    );

    return parseDocumentMutationResponse(
        response,
        'Nie udało się przesłać dokumentu.',
    );
};
