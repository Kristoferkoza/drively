'use client';

import { useCallback, useMemo, useOptimistic, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { useDashboardNavState } from '@/app/(dashboard)/components/DashboardNavStateProvider';

import {
    markAllNotificationsAsReadAction,
    markNotificationAsReadAction,
} from '../../lib/actions';
import type { Notification, NotificationSection } from '../../lib/schemas';
import { applyPendingMark, type NotificationsView } from './optimistic-mark';

interface UseNotificationsListStateParams {
    sections: NotificationSection[];
    unreadCount: number;
}

/**
 * The inbox, showing a mark as done before the server has agreed to it.
 *
 * This used to keep its own copy of the server's sections, flip a tile locally,
 * and put the copy back by hand when the action reported a failure. Three things
 * were wrong with that, all found on 2026-08-09:
 *
 * 1. The undo ran only when the action *returned* `{success: false}`. A rejected
 *    promise (offline, a 502 from the Next server, a redeploy invalidating the
 *    action id) skipped it, so the tile stayed marked read while `read_at` in the
 *    database was still null. The button that would let the reader try again
 *    renders only for an unread tile, so it had unmounted, and the sidebar badge
 *    still showed the old number: two contradictory statements about one fact, on
 *    one screen, with no error text saying which to believe.
 * 2. The backend writes `read_at` before it builds its response
 *    (`users/api/notifications.py`). A failure after that write made the
 *    hand-written undo claim "still unread" about a notification that had just
 *    been read. The undo was the inverse of the display, not of the write.
 * 3. Two quick taps each wrote an absolute `unreadCount`; the earlier response
 *    landing last set the badge to a stale, higher number.
 *
 * `useOptimistic` answers 1 and 3 by construction: the layer is derived from the
 * server value and React drops it when the transition settles, whatever the
 * outcome, so there is no undo to forget and no local number to race. 2 is
 * answered by refusing to guess: every path ends in `router.refresh()`, so the
 * screen shows what the server actually did. The refresh runs inside the
 * transition, which holds the optimistic layer until the fresh data arrives
 * instead of flickering through the stale value on the way.
 */
export const useNotificationsListState = ({
    sections,
    unreadCount,
}: UseNotificationsListStateParams) => {
    const router = useRouter();
    const { setNavState } = useDashboardNavState();
    const [pending, startTransition] = useTransition();

    const serverView = useMemo<NotificationsView>(
        () => ({ sections, unreadCount }),
        [sections, unreadCount],
    );

    const [view, applyMark] = useOptimistic(serverView, applyPendingMark);

    const updateUnreadBadge = useCallback(
        (nextUnreadCount: number) => {
            setNavState((prev) => ({
                ...prev,
                unreadNotificationsCount: nextUnreadCount,
            }));
        },
        [setNavState],
    );

    const findNotification = useCallback(
        (uuid: string): Notification | undefined =>
            view.sections
                .flatMap((section) => section.items)
                .find((notification) => notification.uuid === uuid),
        [view.sections],
    );

    const markAsRead = useCallback(
        (uuid: string) => {
            const notification = findNotification(uuid);
            if (!notification || notification.read) return;

            startTransition(async () => {
                applyMark({ kind: 'one', uuid });

                try {
                    const result = await markNotificationAsReadAction(uuid);

                    if (!result.success) {
                        toast.error(
                            result.message ??
                                'Nie udało się oznaczyć powiadomienia jako przeczytanego.',
                        );
                    } else if (typeof result.unreadCount === 'number') {
                        updateUnreadBadge(result.unreadCount);
                    }
                } catch {
                    // A rejected promise means the request never got an answer,
                    // so the write may or may not have happened. Claiming either
                    // would be a guess; the refresh below asks instead.
                    toast.error(
                        'Nie udało się połączyć z serwerem. Sprawdź połączenie i spróbuj ponownie.',
                    );
                } finally {
                    router.refresh();
                }
            });
        },
        [applyMark, findNotification, router, updateUnreadBadge],
    );

    const markAllAsRead = useCallback(() => {
        startTransition(async () => {
            applyMark({ kind: 'all' });

            try {
                const result = await markAllNotificationsAsReadAction();

                if (!result.success) {
                    toast.error(
                        result.message ??
                            'Nie udało się oznaczyć wszystkich powiadomień jako przeczytanych.',
                    );
                } else {
                    if (typeof result.unreadCount === 'number') {
                        updateUnreadBadge(result.unreadCount);
                    }
                    toast.success(
                        result.message ??
                            'Powiadomienia oznaczone jako przeczytane.',
                    );
                }
            } catch {
                toast.error(
                    'Nie udało się połączyć z serwerem. Sprawdź połączenie i spróbuj ponownie.',
                );
            } finally {
                router.refresh();
            }
        });
    }, [applyMark, router, updateUnreadBadge]);

    const nonEmptySections = useMemo(
        () => view.sections.filter((section) => section.items.length > 0),
        [view.sections],
    );

    return {
        localUnreadCount: view.unreadCount,
        markAllAsRead,
        markAsRead,
        nonEmptySections,
        pending,
        startTransition,
    };
};
