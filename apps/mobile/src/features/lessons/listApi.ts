import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

// Row projection of the school lesson list (GET .../lessons/). The detail
// screen reads the full lesson; a row needs only what it prints, so a new field
// on the serializer costs nothing here.
const lessonRowSchema = z.object({
    uuid: z.string(),
    status: z.string(),
    date: z.string(),
    startTime: z.string(),
    endTime: z.string(),
    studentName: z.string(),
    category: z.string(),
    topicLabel: z.string(),
    instructorName: z.string(),
});

const lessonListSchema = z.object({
    items: z.array(lessonRowSchema),
    totalCount: z.number().int(),
});

export type SchoolLessonRow = z.infer<typeof lessonRowSchema>;
export type SchoolLessonList = z.infer<typeof lessonListSchema>;

export type LessonListFilter = {
    /** Backend status names, uppercase; empty means every status. */
    status?: string[];
    scope?: 'upcoming' | 'settlement' | 'past';
    limit?: number;
};

export function fetchSchoolLessons(
    schoolUuid: string,
    filter: LessonListFilter,
): Promise<SchoolLessonList> {
    const query = new URLSearchParams();
    // `status` repeats rather than joining with a comma: the backend reads it
    // with getlist(), so a joined value would match no status at all.
    for (const status of filter.status ?? []) query.append('status', status);
    if (filter.scope) query.set('scope', filter.scope);
    query.set('limit', String(filter.limit ?? 50));

    return fetchValidated(
        lessonListSchema,
        `/api/v1/schools/memberships/${schoolUuid}/lessons/?${query.toString()}`,
    );
}
