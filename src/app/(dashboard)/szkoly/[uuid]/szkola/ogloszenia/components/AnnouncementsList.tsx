'use client';

import { EmptyState } from '@/components/EmptyState';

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
        return <EmptyState title="Brak ogłoszeń" variant="inline" />;
    }

    return (
        <div className="grid gap-3 xl:grid-cols-2">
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
