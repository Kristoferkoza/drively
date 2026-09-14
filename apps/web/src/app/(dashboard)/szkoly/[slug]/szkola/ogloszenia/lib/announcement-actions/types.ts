import type { FormState } from '@/types/form-state';

import type { Announcement, UpdateAnnouncementInput } from '../schemas';

export interface AnnouncementActionResult extends FormState {
    announcement?: Announcement;
}

export interface CreateAnnouncementInput {
    schoolSlug: string;
    title: string;
    content: string;
    pinned: boolean;
    deadline?: string;
}

export interface UpdateAnnouncementActionInput {
    schoolSlug: string;
    announcementUuid: string;
    payload: UpdateAnnouncementInput;
}
