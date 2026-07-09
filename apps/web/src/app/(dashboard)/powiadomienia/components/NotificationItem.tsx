'use client';

import { useRouter } from 'next/navigation';

import { formatDistanceToNow } from 'date-fns';
import { pl } from 'date-fns/locale';
import { ChevronRight, type LucideIcon } from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

import type { Notification, NotificationStatus } from '../lib/schemas';
import { getNotificationIcon } from '../lib/utils';

interface NotificationItemProps {
    notification: Notification;
    onMarkAsRead: (uuid: string) => void;
}

const statusBorderStyles: Record<NotificationStatus, string> = {
    success: 'border-green-600/50 hover:border-green-600/80',
    warning: 'border-yellow-500/40 hover:border-yellow-600',
    error: 'border-red-600/50 hover:border-red-600/80',
    info: 'border-blue-600/50 hover:border-blue-600/80',
};

const unreadLeftBorderStyles: Record<NotificationStatus, string> = {
    success: 'border-l-green-600',
    warning: 'border-l-yellow-500',
    error: 'border-l-red-600',
    info: 'border-l-blue-600',
};

const statusToBgIconColor: Record<NotificationStatus, BgIconColor> = {
    success: 'green',
    warning: 'yellow',
    error: 'red',
    info: 'blue',
};

export const NotificationItem = ({
    notification,
    onMarkAsRead,
}: NotificationItemProps) => {
    const router = useRouter();

    const Icon: LucideIcon = getNotificationIcon(notification.type);

    const timeAgo = formatDistanceToNow(notification.createdAt, {
        addSuffix: true,
        locale: pl,
    });

    const markAsRead = () => {
        if (!notification.read) {
            onMarkAsRead(notification.uuid);
        }
    };

    const handleOpen = () => {
        markAsRead();
        if (notification.actionUrl) {
            router.push(notification.actionUrl);
        }
    };

    return (
        <div
            className={cn(
                'bg-card relative rounded-xl border p-4 pr-6 transition-all duration-200',
                'hover:shadow-md',
                notification.read
                    ? 'border-border'
                    : cn(
                          'border-l-4',
                          unreadLeftBorderStyles[notification.status],
                          statusBorderStyles[notification.status],
                      ),
            )}
        >
            {/* Klikniecie kafelka oznacza powiadomienie jako przeczytane.
                Rozciagniety, pozycjonowany przycisk lezy nad niepozycjonowana
                trescia, wiec lapie klikniecia calego kafelka bez zagniezdzania
                interaktywnych elementow (akcja ponizej ma z-10). */}
            {!notification.read && (
                <button
                    type="button"
                    onClick={markAsRead}
                    aria-label={`Oznacz jako przeczytane: ${notification.title}`}
                    className="focus-visible:ring-ring absolute inset-0 z-0 cursor-pointer rounded-xl focus-visible:ring-2 focus-visible:outline-none"
                />
            )}

            <div className="flex items-start gap-3">
                <BgIcon
                    icon={Icon}
                    color={statusToBgIconColor[notification.status]}
                />

                {/* Content */}
                <div className="w-full">
                    <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold">{notification.title}</h4>
                        {/* Unread dot */}
                        {!notification.read && (
                            <div className="bg-primary size-2 rounded-full" />
                        )}
                    </div>

                    <p className="text-muted-foreground line-clamp-2 text-sm">
                        {notification.message}
                    </p>

                    <div className="mt-2 flex items-center justify-between">
                        <span className="text-muted-foreground text-xs">
                            {timeAgo}
                        </span>

                        {notification.actionUrl && (
                            <Button
                                type="button"
                                variant="link"
                                size="xs"
                                className="relative z-10 p-2 text-xs has-[>svg]:px-2"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpen();
                                }}
                            >
                                {notification.actionLabel ?? 'Zobacz więcej'}
                                <ChevronRight
                                    className="size-3 shrink-0"
                                    aria-hidden="true"
                                />
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
