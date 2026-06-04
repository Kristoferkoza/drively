'use client';

import { Calendar, Pin, User } from 'lucide-react';

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

import { formatDate } from '@/lib/formatters/date';

import type { Announcement } from '../lib/schemas';
import { AnnouncementViewDialogActions } from './AnnouncementViewDialogActions';

export const AnnouncementViewDialog = ({
    item,
    open,
    onOpenChange,
    canManageAnnouncements,
    onTogglePin,
    onEdit,
    onDelete,
}: {
    item: Announcement;
    open: boolean;
    onOpenChange(open: boolean): void;
    canManageAnnouncements: boolean;
    onTogglePin(): void;
    onEdit(): void;
    onDelete(): void;
}) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
            <DialogHeader>
                <div className="flex items-center gap-2">
                    {item.pinned && (
                        <Pin
                            className="text-destructive size-4 shrink-0"
                            aria-hidden="true"
                        />
                    )}
                    <DialogTitle>{item.title}</DialogTitle>
                </div>

                <DialogDescription className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-sm">
                    <span className="inline-flex items-center gap-1">
                        <Calendar
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        {formatDate(item.date)}
                    </span>

                    <span className="inline-flex items-center gap-1">
                        <User className="size-4 shrink-0" aria-hidden="true" />
                        {item.authorName}
                    </span>

                    {item.editedAt && (
                        <span className="italic">
                            edytowano {formatDate(item.editedAt)}
                        </span>
                    )}
                </DialogDescription>
            </DialogHeader>

            <div className="py-2 text-sm whitespace-pre-line">
                {item?.content}
            </div>

            {canManageAnnouncements && (
                <AnnouncementViewDialogActions
                    pinned={item.pinned}
                    onTogglePin={onTogglePin}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            )}
        </DialogContent>
    </Dialog>
);
