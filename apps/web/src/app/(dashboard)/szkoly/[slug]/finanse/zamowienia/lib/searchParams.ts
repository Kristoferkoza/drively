import { createPaginationLoader } from '@/lib/pagination';
import { serviceOrderFilterParsers } from '@/lib/school-services/searchParams';

export const loadSchoolServiceOrdersSearchParams = createPaginationLoader(
    serviceOrderFilterParsers,
);
