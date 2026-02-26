'use client';

import { useRouter } from 'next/navigation';

import { formatDistanceToNow } from 'date-fns';
import { pl } from 'date-fns/locale';
import { ChevronRight, type LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

import type { Notification, NotificationStatus } from '../lib/schemas';
import { getNotificationIcon } from '../lib/utils';

interface NotificationItemProps {
    notification: Notification;
    onMarkAsRead?: (uuid: string) => void | Promise<void>;
}

const statusBorderStyles: Record<NotificationStatus, string> = {
    success: 'border-success/20',
    warning: 'border-yellow-500/20',
    error: 'border-destructive/20',
    info: 'border-primary/20',
};

const unreadLeftBorderStyles: Record<NotificationStatus, string> = {
    success: 'border-l-success',
    warning: 'border-l-yellow-500',
    error: 'border-l-destructive',
    info: 'border-l-primary',
};

const iconBgStyles: Record<NotificationStatus, string> = {
    success: 'bg-success/10',
    warning: 'bg-yellow-500/10',
    error: 'bg-destructive/10',
    info: 'bg-primary/10',
};

const iconColorStyles: Record<NotificationStatus, string> = {
    success: 'text-success',
    warning: 'text-yellow-500',
    error: 'text-destructive',
    info: 'text-primary',
};

export function NotificationItem({
    notification,
    onMarkAsRead,
}: NotificationItemProps) {
    const router = useRouter();

    const Icon: LucideIcon = getNotificationIcon(notification.type);

    const timeAgo = formatDistanceToNow(notification.createdAt, {
        addSuffix: true,
        locale: pl,
    });

    const markAsRead = () => {
        if (!notification.read) {
            void onMarkAsRead?.(notification.uuid);
        }
    };

    const handleOpen = () => {
        markAsRead();
        if (notification.actionUrl) {
            router.push(notification.actionUrl);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpen();
        }
    };

    return (
        <div
            role="button"
            tabIndex={0}
            onClick={markAsRead}
            onKeyDown={handleKeyDown}
            className={cn(
                'relative rounded-xl border p-4 transition-all duration-200',
                'hover:border-primary/30 hover:shadow-md',
                notification.read
                    ? 'bg-card border-border'
                    : 'bg-card border-l-4',
                !notification.read &&
                    unreadLeftBorderStyles[notification.status],
                statusBorderStyles[notification.status],
            )}
        >
            <div className="flex gap-3">
                {/* Icon */}
                <div
                    className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-full',
                        iconBgStyles[notification.status],
                    )}
                >
                    <Icon
                        className={cn(
                            'size-5',
                            iconColorStyles[notification.status],
                        )}
                        aria-hidden="true"
                    />
                </div>

                {/* Content */}
                <div className="w-full">
                    <h4 className="font-bold">{notification.title}</h4>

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
                                variant="ghost"
                                size="xs"
                                className="text-primary hover:text-primary text-xs"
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

            {/* Unread dot */}
            {!notification.read && (
                <div className="bg-primary absolute top-4 right-12 size-2 rounded-full" />
            )}
        </div>
    );
}
