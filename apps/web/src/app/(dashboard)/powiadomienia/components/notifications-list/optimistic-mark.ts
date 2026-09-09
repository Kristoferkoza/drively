import type { NotificationSection } from '../../lib/schemas';

export interface NotificationsView {
    sections: NotificationSection[];
    unreadCount: number;
}

export type PendingMark = { kind: 'one'; uuid: string } | { kind: 'all' };

const setNotificationReadInSections = (
    sections: NotificationSection[],
    uuid: string,
    read: boolean,
): NotificationSection[] =>
    sections.map((section) => ({
        ...section,
        items: section.items.map((notification) =>
            notification.uuid === uuid
                ? { ...notification, read }
                : notification,
        ),
    }));

const markAllSectionsAsRead = (
    sections: NotificationSection[],
): NotificationSection[] =>
    sections.map((section) => ({
        ...section,
        items: section.items.map((notification) => ({
            ...notification,
            read: true,
        })),
    }));

// The optimistic layer over the inbox, with no React in it. React applies it
// over the server value and throws it away when the transition settles, so
// nothing here is ever undone by hand. Its own module because the hook that
// uses it imports `next/navigation` and `sonner`, which a plain `node:test` run
// cannot load. It does not touch the sidebar badge, which is shared.
export const applyPendingMark = (
    current: NotificationsView,
    mark: PendingMark,
): NotificationsView =>
    mark.kind === 'all'
        ? {
              sections: markAllSectionsAsRead(current.sections),
              unreadCount: 0,
          }
        : {
              sections: setNotificationReadInSections(
                  current.sections,
                  mark.uuid,
                  true,
              ),
              // The count cannot go below zero even if it and the tiles disagree.
              unreadCount: Math.max(current.unreadCount - 1, 0),
          };
