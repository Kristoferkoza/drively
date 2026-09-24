import type { MutationResult } from '@/server/read-mutation';

import type { SchoolService } from './schemas';

export type SchoolServiceMutationResult = MutationResult<
    'service',
    SchoolService
>;
