import { routePath } from './path';

export const myCourseRoutes = {
    list: routePath('/moje-kursy'),
    drivingHourBalances: routePath('/moje-kursy/jazdy-doszkalajace'),
    details: routePath('/moje-kursy/{courseUuid}'),
} as const;
