import 'server-only';

import {
    parseApiMutationResponse,
    type ApiMutationResult,
} from '@/lib/api-errors';
import { api, queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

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
    schoolSlug,
    documentUuid,
    status,
    documentNumber,
    note,
}: SchoolCourseDocumentUpdateInput): Promise<SchoolCourseDocumentMutationResult> => {
    const response = await api.patch(
        schoolsApiPaths.membershipDocument.format({
            schoolSlug,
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
    schoolSlug: string,
    documentUuid: string,
    formData: FormData,
): Promise<SchoolCourseDocumentMutationResult> => {
    const response = await api.postForm(
        schoolsApiPaths.membershipDocumentUpload.format({
            schoolSlug,
            documentUuid,
        }),
        formData,
    );

    return parseDocumentMutationResponse(
        response,
        'Nie udało się przesłać dokumentu.',
    );
};

export const deleteSchoolCourseDocumentAttachmentService = async (
    schoolSlug: string,
    documentUuid: string,
    attachmentUuid: string,
): Promise<SchoolCourseDocumentMutationResult> => {
    const response = await api.del(
        schoolsApiPaths.membershipDocumentAttachment.format({
            schoolSlug,
            documentUuid,
            attachmentUuid,
        }),
    );

    return parseDocumentMutationResponse(
        response,
        'Nie udało się usunąć załącznika.',
    );
};
