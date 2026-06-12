'use client';

import { Pagination } from '@/components/pagination';

import type { NotificationSection } from '../lib/schemas';
import { NotificationsEmptyState } from './notifications-list/NotificationsEmptyState';
import { NotificationsListToolbar } from './notifications-list/NotificationsListToolbar';
import { NotificationsSection } from './notifications-list/NotificationsSection';
import { useNotificationsListState } from './notifications-list/useNotificationsListState';

export const NotificationsList = ({
    sections,
    totalCount,
    unreadCount,
}: {
    sections: NotificationSection[];
    totalCount: number;
    unreadCount: number;
}) => {
    const {
        localUnreadCount,
        markAllAsRead,
        markAsRead,
        nonEmptySections,
        pending,
        startTransition,
    } = useNotificationsListState({ sections, unreadCount });

    if (nonEmptySections.length === 0) {
        return <NotificationsEmptyState />;
    }

    return (
        <div className="space-y-6">
            <NotificationsListToolbar
                pending={pending}
                unreadCount={localUnreadCount}
                onMarkAllAsRead={markAllAsRead}
            />

            {nonEmptySections.map((section) => (
                <NotificationsSection
                    key={section.id}
                    section={section}
                    onMarkAsRead={markAsRead}
                />
            ))}

            <Pagination
                totalItems={totalCount}
                pending={pending}
                startTransition={startTransition}
            />
        </div>
    );
};
