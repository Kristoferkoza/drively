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

// React applies this over the server value and throws it away when the
// transition settles, so nothing is ever undone by hand. Its own module because
// the hook importing it pulls `next/navigation`, which `node:test` cannot load.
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
