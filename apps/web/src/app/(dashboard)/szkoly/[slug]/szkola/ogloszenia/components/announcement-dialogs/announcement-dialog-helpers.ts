import type { Announcement } from '../../lib/schemas';

// Creating and editing offer one control under one name for the same flag.
export const announcementPinnedField = {
    name: 'pinned',
    label: 'Przypnij ogłoszenie',
    description: 'Przypięte ogłoszenie będzie widoczne wyżej na liście.',
    className: 'items-center justify-between',
    contentClassName: 'flex-1',
    checkboxClassName: 'mt-0',
} as const;

export const sortAnnouncements = (items: Announcement[]) =>
    [...items].sort((first, second) => {
        if (first.pinned !== second.pinned) {
            return Number(second.pinned) - Number(first.pinned);
        }

        return new Date(second.date).getTime() - new Date(first.date).getTime();
    });
