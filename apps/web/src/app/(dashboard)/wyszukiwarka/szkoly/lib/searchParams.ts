import { createPaginationLoader } from '@/lib/pagination';

import { schoolSearchFilterParsers } from './school-search-query-state';

export const loadDrivingSchoolsSearchParams = createPaginationLoader(
    schoolSearchFilterParsers,
);
