import type { MutationResult } from '@/server/read-mutation';

import type { CourseOffer } from './schemas';

export type CourseOfferMutationResult = MutationResult<'offer', CourseOffer>;
