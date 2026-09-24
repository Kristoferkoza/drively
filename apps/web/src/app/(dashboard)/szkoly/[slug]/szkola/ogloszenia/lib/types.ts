import type { MutationResult } from '@/server/read-mutation';

import type { Announcement } from './schemas';

export type AnnouncementMutationResult = MutationResult<
    'announcement',
    Announcement
>;

export type AnnouncementDeleteResult = MutationResult<'deleted'>;
