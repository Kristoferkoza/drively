import { routePath } from './path';

export const myCourseRoutes = {
    list: routePath('/moje-kursy'),
    details: routePath('/moje-kursy/{courseUuid}'),
} as const;
