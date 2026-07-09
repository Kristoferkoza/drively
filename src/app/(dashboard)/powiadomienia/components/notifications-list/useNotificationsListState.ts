'use client';

import { useCallback, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { useDashboardNavState } from '@/app/(dashboard)/components/DashboardNavStateProvider';

import {
    markAllNotificationsAsReadAction,
    markNotificationAsReadAction,
} from '../../lib/actions';
import type { Notification, NotificationSection } from '../../lib/schemas';

interface UseNotificationsListStateParams {
    sections: NotificationSection[];
    unreadCount: number;
}

interface LocalNotificationsState {
    sourceKey: string;
    sections: NotificationSection[];
    unreadCount: number;
}

const buildNotificationsSourceKey = (
    sections: NotificationSection[],
    unreadCount: number,
) => JSON.stringify({ sections, unreadCount });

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

export const useNotificationsListState = ({
    sections,
    unreadCount,
}: UseNotificationsListStateParams) => {
    const router = useRouter();
    const { setNavState } = useDashboardNavState();
    const [pending, startTransition] = useTransition();
    const sourceKey = useMemo(
        () => buildNotificationsSourceKey(sections, unreadCount),
        [sections, unreadCount],
    );
    const [localState, setLocalState] = useState<LocalNotificationsState>(
        () => ({
            sourceKey,
            sections,
            unreadCount,
        }),
    );
    const resolvedLocalState =
        localState.sourceKey === sourceKey
            ? localState
            : { sourceKey, sections, unreadCount };
    const localSections = resolvedLocalState.sections;
    const localUnreadCount = resolvedLocalState.unreadCount;

    const updateLocalState = useCallback(
        (
            updater: (
                state: LocalNotificationsState,
            ) => LocalNotificationsState,
        ) => {
            setLocalState((prev) =>
                updater(
                    prev.sourceKey === sourceKey
                        ? prev
                        : { sourceKey, sections, unreadCount },
                ),
            );
        },
        [sections, sourceKey, unreadCount],
    );

    const updateUnreadBadge = useCallback(
        (nextUnreadCount: number) => {
            setNavState((prev) => ({
                ...prev,
                unreadNotificationsCount: nextUnreadCount,
            }));
        },
        [setNavState],
    );

    const setNotificationRead = useCallback(
        (uuid: string, read: boolean) => {
            updateLocalState((prev) => ({
                ...prev,
                sections: setNotificationReadInSections(
                    prev.sections,
                    uuid,
                    read,
                ),
            }));
        },
        [updateLocalState],
    );

    const findNotification = useCallback(
        (uuid: string): Notification | undefined =>
            localSections
                .flatMap((section) => section.items)
                .find((notification) => notification.uuid === uuid),
        [localSections],
    );

    const markAsRead = useCallback(
        (uuid: string) => {
            const notification = findNotification(uuid);
            if (!notification || notification.read) return;

            setNotificationRead(uuid, true);
            updateLocalState((prev) => ({
                ...prev,
                unreadCount: Math.max(prev.unreadCount - 1, 0),
            }));

            startTransition(async () => {
                const result = await markNotificationAsReadAction(uuid);

                if (result.success && typeof result.unreadCount === 'number') {
                    const nextUnreadCount = result.unreadCount;

                    updateLocalState((prev) => ({
                        ...prev,
                        unreadCount: nextUnreadCount,
                    }));
                    updateUnreadBadge(nextUnreadCount);
                    router.refresh();
                    return;
                }

                setNotificationRead(uuid, false);
                updateLocalState((prev) => ({
                    ...prev,
                    unreadCount: prev.unreadCount + 1,
                }));
                toast.error(
                    result.message ??
                        'Nie udało się oznaczyć powiadomienia jako przeczytanego.',
                );
            });
        },
        [
            findNotification,
            router,
            setNotificationRead,
            updateLocalState,
            updateUnreadBadge,
        ],
    );

    const markAllAsRead = useCallback(() => {
        updateLocalState((prev) => ({
            ...prev,
            sections: markAllSectionsAsRead(prev.sections),
            unreadCount: 0,
        }));

        startTransition(async () => {
            const result = await markAllNotificationsAsReadAction();

            if (result.success && typeof result.unreadCount === 'number') {
                updateUnreadBadge(result.unreadCount);
                toast.success(
                    result.message ??
                        'Powiadomienia oznaczone jako przeczytane.',
                );
                router.refresh();
                return;
            }

            updateLocalState(() => ({
                sourceKey,
                sections,
                unreadCount,
            }));
            toast.error(
                result.message ??
                    'Nie udało się oznaczyć wszystkich powiadomień jako przeczytanych.',
            );
        });
    }, [
        router,
        sections,
        sourceKey,
        unreadCount,
        updateLocalState,
        updateUnreadBadge,
    ]);

    const nonEmptySections = useMemo(
        () => localSections.filter((section) => section.items.length > 0),
        [localSections],
    );

    return {
        localUnreadCount,
        markAllAsRead,
        markAsRead,
        nonEmptySections,
        pending,
        startTransition,
    };
};
