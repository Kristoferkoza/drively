import 'server-only';

import {
    rawLessonDocumentationOutstandingListResponseSchema,
    type LessonDocumentationOutstandingListResponse,
} from '@/lib/lesson/documentation-schemas';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

interface FetchOutstandingDocumentationParams {
    instructor?: string | null;
    dueLevel?: string | null;
    limit?: number;
    offset?: number;
}

const EMPTY_OUTSTANDING_RESPONSE: LessonDocumentationOutstandingListResponse = {
    count: 0,
    results: [],
};

export const fetchOutstandingDocumentation = async (
    schoolSlug: string,
    params: FetchOutstandingDocumentationParams = {},
): Promise<LessonDocumentationOutstandingListResponse> => {
    return query(
        schoolsApiPaths.membershipLessonDocumentationOutstanding.format({
            schoolSlug,
        }),
        rawLessonDocumentationOutstandingListResponseSchema,
        {
            params: {
                instructor: params.instructor,
                due_level: params.dueLevel,
                limit: params.limit,
                offset: params.offset,
            },
            fallback: EMPTY_OUTSTANDING_RESPONSE,
            fallbackStatuses: [401, 403, 404],
        },
    );
};
