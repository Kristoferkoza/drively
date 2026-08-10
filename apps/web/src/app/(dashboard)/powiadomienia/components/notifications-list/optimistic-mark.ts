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

/**
 * The optimistic layer over the inbox, with no React in it.
 *
 * React applies this over the server value and throws it away when the transition
 * settles, whatever the outcome, so nothing here ever has to be undone by hand.
 * It lives in its own module because the hook that uses it imports `next/navigation`
 * and `sonner`, which a plain `node:test` run cannot load, and this is the part
 * worth testing (`apps/web/tests/notifications/optimistic-mark.test.ts`).
 *
 * Note what it does not touch: the sidebar badge. That number is shared with every
 * other page, so it only ever carries a value the server sent.
 */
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
