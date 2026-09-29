'use client';

import { EmptyState } from '@/components/EmptyState';

import type { Announcement } from '../lib/schemas';
import { AnnouncementsListItem } from './AnnouncementsListItem';

export const AnnouncementsList = ({
    announcements,
    onSelect,
    canManage = false,
}: {
    announcements: Announcement[];
    onSelect: (announcement: Announcement) => void;
    canManage?: boolean;
}) => {
    if (announcements.length === 0) {
        return (
            <EmptyState
                title="Brak ogłoszeń"
                description={
                    canManage
                        ? 'Ogłoszenia trafiają do kursantów i zespołu szkoły. Pierwsze dodasz przyciskiem „Dodaj ogłoszenie" powyżej.'
                        : 'Ogłoszenia publikuje biuro lub właściciel szkoły, gdy się pojawią, zobaczysz je tutaj.'
                }
                variant="inline"
            />
        );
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
