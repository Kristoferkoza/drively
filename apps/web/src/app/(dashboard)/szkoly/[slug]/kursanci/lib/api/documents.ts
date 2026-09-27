import 'server-only';

import { api, queryOrForbidden, type Forbidden } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    rawDocumentBulkExportSchema,
    type DocumentBulkExport,
} from '../schemas/document-bulk-export';

export interface SchoolDocumentBulkExportParams {
    closedFrom?: string;
    closedTo?: string;
    readyOnly?: boolean;
    preview?: boolean;
}

/** A 400 here carries a message the office can act on and must not be swallowed into an empty state. */
export const getSchoolDocumentBulkExport = async (
    schoolSlug: string,
    {
        closedFrom,
        closedTo,
        readyOnly,
        preview,
    }: SchoolDocumentBulkExportParams,
): Promise<DocumentBulkExport | Forbidden | null> => {
    return queryOrForbidden(
        schoolsApiPaths.membershipDocumentBulkExport.format({ schoolSlug }),
        rawDocumentBulkExportSchema,
        {
            params: {
                closedFrom,
                closedTo,
                readyOnly: readyOnly ? 'true' : undefined,
                preview: preview ? 'true' : undefined,
            },
            nullableStatuses: [404],
        },
    );
};

/** The raw answer: a refusal carries the sentence the office reads, a 429 its wait. */
export const getSchoolDocumentBulkDownload = async (
    schoolSlug: string,
    { closedFrom, closedTo, readyOnly }: SchoolDocumentBulkExportParams,
): Promise<Response> =>
    api.get(
        schoolsApiPaths.membershipDocumentBulkDownload.format({ schoolSlug }),
        {
            closedFrom,
            closedTo,
            readyOnly: readyOnly ? 'true' : undefined,
        },
    );
