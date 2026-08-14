import { routePath } from './path';

export const myCourseRoutes = {
    list: routePath('/moje-kursy'),
    drivingHourBalances: routePath('/moje-kursy/jazdy-doszkalajace'),
    serviceOrders: routePath('/moje-kursy/uslugi'),
    details: routePath('/moje-kursy/{courseUuid}'),
    detailsBooking: routePath('/moje-kursy/{courseUuid}/jazdy'),
    detailsFormalities: routePath('/moje-kursy/{courseUuid}/formalnosci'),
} as const;
