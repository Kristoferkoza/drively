import type { FormState } from '@/types/formState';

import type { Announcement, UpdateAnnouncementInput } from '../schemas';

export interface AnnouncementActionResult extends FormState {
    announcement?: Announcement;
}

export interface CreateAnnouncementInput {
    schoolUuid: string;
    title: string;
    content: string;
    pinned: boolean;
    deadline?: string;
}

export interface UpdateAnnouncementActionInput {
    schoolUuid: string;
    announcementUuid: string;
    payload: UpdateAnnouncementInput;
}
