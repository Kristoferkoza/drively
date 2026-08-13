'use client';

import { useRouter } from 'next/navigation';

import { formatDistanceToNow } from 'date-fns';
import { pl } from 'date-fns/locale';
import { ChevronRight, type LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

import type { Notification } from '../lib/schemas';
import { getNotificationIcon } from '../lib/utils';

interface NotificationItemProps {
    notification: Notification;
    onMarkAsRead: (uuid: string) => void;
}

/** Square wash tile holding the type glyph, monochrome: the notification type,
    not its status, drives the icon. */
const NotificationTypeIcon = ({ icon: Icon }: { icon: LucideIcon }) => (
    <span
        className="text-info-text flex size-9 shrink-0 items-center justify-center rounded-md bg-blue-600/12"
        aria-hidden="true"
    >
        <Icon className="size-5" />
    </span>
);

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
                // Edge over decoration (DESIGN.md §5): one neutral card, and the
                // unread accent is the primary left bar, not a per-status colour.
                'bg-card relative rounded-md border p-4 pr-6 transition-colors',
                !notification.read && 'border-l-primary border-l-4',
            )}
        >
            {/* Clicking the tile marks the notification as read. The stretched,
                positioned button sits above the non-positioned content, so it
                catches clicks on the whole tile without nesting interactive
                elements (the action below has z-10). */}
            {!notification.read && (
                <button
                    type="button"
                    onClick={markAsRead}
                    aria-label={`Oznacz jako przeczytane: ${notification.title}`}
                    className="focus-visible:focus-ring absolute inset-0 z-0 cursor-pointer rounded-md"
                />
            )}

            <div className="flex items-start gap-3">
                <NotificationTypeIcon icon={Icon} />

                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-balance">
                            {notification.title}
                        </h4>
                        {/* Unread dot */}
                        {!notification.read && (
                            <div className="bg-primary mt-1.5 size-2 shrink-0 rounded-full" />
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
                                icon={ChevronRight}
                                iconPosition="end"
                                iconClassName="size-3 shrink-0"
                                className="relative z-10 p-2 text-xs has-[>svg]:px-2"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpen();
                                }}
                            >
                                {notification.actionLabel ?? 'Zobacz więcej'}
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
