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
        return (
            <EmptyState title="Brak ogłoszeń" variant="inline" />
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
