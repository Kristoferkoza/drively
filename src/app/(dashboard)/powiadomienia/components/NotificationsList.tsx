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

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { SectionHeader } from '@/components/SectionHeader';
import { Pagination } from '@/components/pagination';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { useDashboardNavState } from '@/app/(dashboard)/components/DashboardNavStateProvider';

import {
    markAllNotificationsAsReadAction,
    markNotificationAsReadAction,
} from '../lib/actions';
import type { Notification, NotificationSection } from '../lib/schemas';
import { getSectionTitle } from '../lib/utils';
import { NotificationItem } from './NotificationItem';

export const NotificationsList = ({
    sections,
    totalCount,
    unreadCount,
}: {
    sections: NotificationSection[];
    totalCount: number;
    unreadCount: number;
}) => {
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
            prev.map((section) => ({
                ...section,
                items: section.items.map((notification) =>
                    notification.uuid === uuid
                        ? { ...notification, read }
                        : notification,
                ),
            })),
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
        setLocalSections((prev) =>
            prev.map((section) => ({
                ...section,
                items: section.items.map((notification) => ({
                    ...notification,
                    read: true,
                })),
            })),
        );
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
        () => localSections.filter((s) => s.items.length > 0),
        [localSections],
    );

    if (nonEmptySections.length === 0) {
        return (
            <EmptyState
                title="Brak powiadomień"
                description={
                    'Gdy pojawią się nowe wydarzenia (np. zmiana terminu jazdy, ' +
                    'płatność lub egzamin), zobaczysz je tutaj.'
                }
                action={
                    <EmptyStateAction href="/strona-glowna">
                        Wróć na stronę główną
                    </EmptyStateAction>
                }
            />
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-muted-foreground text-sm">
                    Kanał platformowy jest aktywny teraz. E-mail, SMS i push są
                    przygotowane w kontrakcie API do późniejszego podłączenia.
                </p>

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={pending || localUnreadCount === 0}
                    onClick={markAllAsRead}
                >
                    Oznacz wszystkie jako przeczytane
                    {pending && <Spinner />}
                </Button>
            </div>

            {nonEmptySections.map((section) => (
                <section key={section.id} className="space-y-2">
                    <SectionHeader
                        label={getSectionTitle(section.id)}
                        headingTag="h3"
                    />

                    <ul className="space-y-2">
                        {section.items.map((notification) => (
                            <li key={notification.uuid}>
                                <NotificationItem
                                    notification={notification}
                                    onMarkAsRead={markAsRead}
                                />
                            </li>
                        ))}
                    </ul>
                </section>
            ))}

            <Pagination
                totalItems={totalCount}
                pending={pending}
                startTransition={startTransition}
            />
        </div>
    );
};
