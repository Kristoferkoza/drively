import { licenseCategoryCodeSchema } from '@/lib/category';
import { dateTimeSchema } from '@/lib/schemas/transforms';
import z from 'zod';

const upcomingLessonSchema = z
    .object({
        uuid: z.uuid(),
        studentFirstName: z.string(),
        studentLastName: z.string(),

        datetime: dateTimeSchema,
        duration: z.int(),
        category: licenseCategoryCodeSchema,

        schoolUuid: z.uuid(),
    })
    .transform((lesson) => ({
        ...lesson,
        studentFullName: `${lesson.studentFirstName} ${lesson.studentLastName}`,
    }));

export const upcomingLessonsPreviewSchema = z.object({
    totalCount: z.int(),
    items: z.array(upcomingLessonSchema),
});

export type UpcomingLesson = z.infer<typeof upcomingLessonSchema>;
export type UpcomingLessonsPreview = z.infer<
    typeof upcomingLessonsPreviewSchema
>;
