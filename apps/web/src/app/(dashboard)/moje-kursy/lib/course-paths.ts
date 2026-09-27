import { myCourseRoutes } from '@/lib/routes';

export const COURSE_PATHS = (courseUuid: string) => [
    myCourseRoutes.list.format(),
    myCourseRoutes.details.format({ courseUuid }),
];
