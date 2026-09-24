import { createPaginationLoader } from '@/lib/pagination';
import { serviceOrderFilterParsers } from '@/lib/school-services/searchParams';

export const loadMyServiceOrdersSearchParams = createPaginationLoader(
    serviceOrderFilterParsers,
);
