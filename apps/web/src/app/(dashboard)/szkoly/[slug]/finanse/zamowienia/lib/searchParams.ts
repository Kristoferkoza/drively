import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';
import {
    serviceOrderFilterParsers,
    serviceOrderPeriodParsers,
} from '@/lib/school-services/searchParams';

// The school's list adds the purchase period and the order to the learner's filters.
export const loadSchoolServiceOrdersSearchParams = createPaginationLoader({
    ...serviceOrderFilterParsers,
    ...serviceOrderPeriodParsers,
    sortowanie: parseAsString.withDefault(''),
});
