import type { Announcement } from '../../lib/schemas';

export const sortAnnouncements = (items: Announcement[]) =>
    [...items].sort((first, second) => {
        if (first.pinned !== second.pinned) {
            return Number(second.pinned) - Number(first.pinned);
        }

        return new Date(second.date).getTime() - new Date(first.date).getTime();
    });
