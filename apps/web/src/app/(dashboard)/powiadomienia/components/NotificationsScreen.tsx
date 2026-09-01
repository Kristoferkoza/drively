'use client';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Pagination } from '@/components/pagination';

import type { NotificationSection } from '../lib/schemas';
import { MarkAllAsReadButton } from './notifications-list/MarkAllAsReadButton';
import { NotificationsEmptyState } from './notifications-list/NotificationsEmptyState';
import { NotificationsSection } from './notifications-list/NotificationsSection';
import { useNotificationsListState } from './notifications-list/useNotificationsListState';

/**
 * The inbox, header included.
 *
 * "Oznacz wszystkie jako przeczytane" acts on the whole screen, so it belongs
 * on the line that names the screen, next to the unread count it changes.
 * `DashboardHeader` has always taken that slot; the button could not reach it
 * because the state it needs lives in a hook, and the hook lived below the
 * header. The client boundary moves up by one level instead.
 */
export const NotificationsScreen = ({
    description,
    sections,
    totalCount,
    unreadCount,
}: {
    description: string;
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

    const isEmpty = nonEmptySections.length === 0;

    return (
        <div className="space-y-6">
            <DashboardHeader title="Powiadomienia" description={description}>
                {!isEmpty && (
                    <MarkAllAsReadButton
                        pending={pending}
                        unreadCount={localUnreadCount}
                        onMarkAllAsRead={markAllAsRead}
                    />
                )}
            </DashboardHeader>

            {isEmpty ? (
                <NotificationsEmptyState />
            ) : (
                <>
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
                </>
            )}
        </div>
    );
};
