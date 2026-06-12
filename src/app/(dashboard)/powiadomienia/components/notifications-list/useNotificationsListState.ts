'use client';

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    useTransition,
} from 'react';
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
    const [localSections, setLocalSections] =
        useState<NotificationSection[]>(sections);
    const [localUnreadCount, setLocalUnreadCount] = useState(unreadCount);

    useEffect(() => {
        setLocalSections(sections);
        setLocalUnreadCount(unreadCount);
    }, [sections, unreadCount]);

    const updateUnreadBadge = useCallback(
        (nextUnreadCount: number) => {
            setNavState((prev) => ({
                ...prev,
                unreadNotificationsCount: nextUnreadCount,
            }));
        },
        [setNavState],
    );

    const setNotificationRead = useCallback((uuid: string, read: boolean) => {
        setLocalSections((prev) =>
            setNotificationReadInSections(prev, uuid, read),
        );
    }, []);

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
            setLocalUnreadCount((prev) => Math.max(prev - 1, 0));

            startTransition(async () => {
                const result = await markNotificationAsReadAction(uuid);

                if (result.success && typeof result.unreadCount === 'number') {
                    setLocalUnreadCount(result.unreadCount);
                    updateUnreadBadge(result.unreadCount);
                    router.refresh();
                    return;
                }

                setNotificationRead(uuid, false);
                setLocalUnreadCount((prev) => prev + 1);
                toast.error(
                    result.message ??
                        'Nie udało się oznaczyć powiadomienia jako przeczytanego.',
                );
            });
        },
        [findNotification, router, setNotificationRead, updateUnreadBadge],
    );

    const markAllAsRead = useCallback(() => {
        setLocalSections((prev) => markAllSectionsAsRead(prev));
        setLocalUnreadCount(0);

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

            setLocalSections(sections);
            setLocalUnreadCount(unreadCount);
            toast.error(
                result.message ??
                    'Nie udało się oznaczyć wszystkich powiadomień jako przeczytanych.',
            );
        });
    }, [router, sections, unreadCount, updateUnreadBadge]);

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
