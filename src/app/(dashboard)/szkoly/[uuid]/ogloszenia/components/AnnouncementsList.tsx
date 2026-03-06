'use client';

import type { Announcement } from '../lib/schemas';
import { AnnouncementsListItem } from './AnnouncementsListItem';

export const AnnouncementsList = ({
    announcements,
    onSelect,
}: {
    announcements: Announcement[];
    onSelect(announcement: Announcement): void;
}) => {
    if (announcements.length === 0) {
        return (
            <p className="text-muted-foreground py-10 text-center text-sm">
                Brak ogłoszeń
            </p>
        );
    }

    return (
        <div className="space-y-3">
            {announcements.map((announcement) => (
                <AnnouncementsListItem
                    key={announcement.uuid}
                    item={announcement}
                    onClick={() => onSelect(announcement)}
                />
            ))}
        </div>
    );
};
