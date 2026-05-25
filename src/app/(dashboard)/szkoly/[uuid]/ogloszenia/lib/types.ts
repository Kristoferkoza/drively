import type { Announcement } from './schemas';

export interface AnnouncementMutationResult {
    success: boolean;
    status: number;
    announcement?: Announcement;
}
