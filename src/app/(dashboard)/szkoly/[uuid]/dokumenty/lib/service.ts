import 'server-only';

import { api, type QueryParams } from '@/server';

import {
    rawSchoolCourseDocumentListResponseSchema,
    rawSchoolCourseDocumentSchema,
    type SchoolCourseDocument,
    type SchoolCourseDocumentListResponse,
    type SchoolCourseDocumentUpdateInput,
} from './schemas';

export interface SchoolDocumentsParams {
    search?: string;
    category?: string;
    type?: string;
    status?: string;
    limit: number;
    offset: number;
}

const getDocumentsPath = (schoolUuid: string) =>
    `/api/v1/schools/memberships/${schoolUuid}/documents/`;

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
        getDocumentsPath(schoolUuid),
        buildSchoolDocumentsParams(params),
    );

    if (!response.ok) {
        throw new Error('SCHOOL_DOCUMENTS_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawSchoolCourseDocumentListResponseSchema.parse(raw);
};

export const updateSchoolCourseDocumentService = async ({
    schoolUuid,
    documentUuid,
    status,
    documentNumber,
    note,
}: SchoolCourseDocumentUpdateInput): Promise<SchoolCourseDocument | null> => {
    const response = await api.patch(
        `${getDocumentsPath(schoolUuid)}${documentUuid}/`,
        { status, documentNumber, note },
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('SCHOOL_DOCUMENT_UPDATE_FAILED');
    }

    const raw = await response.json();
    return rawSchoolCourseDocumentSchema.parse(raw);
};
