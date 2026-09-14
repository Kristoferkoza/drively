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

// `useOptimistic`, not a hand-kept copy: the old undo ran only on a returned
// failure, so a rejected promise left a tile read against a null `read_at`, and
// two quick taps wrote an absolute `unreadCount` out of order.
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
