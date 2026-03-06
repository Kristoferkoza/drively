'use client';

import { Calendar, Pencil, Pin, PinOff, Trash2, User } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

import { formatDate } from '@/utils/date';

import type { Announcement } from '../lib/schemas';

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
}) => {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <div className="flex items-center gap-2">
                        {item?.pinned && (
                            <Pin
                                className="text-destructive size-4 shrink-0"
                                aria-hidden="true"
                            />
                        )}
                        <DialogTitle>{item?.title}</DialogTitle>
                    </div>

                    <DialogDescription className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-sm">
                        <span className="inline-flex items-center gap-1">
                            <Calendar className="size-4 shrink-0" />
                            {item && formatDate(item.date)}
                        </span>

                        <span className="inline-flex items-center gap-1">
                            <User className="size-4 shrink-0" />
                            {item?.authorName}
                        </span>

                        {item?.editedAt && (
                            <span className="italic">
                                edytowano {formatDate(item.editedAt)}
                            </span>
                        )}
                    </DialogDescription>
                </DialogHeader>

                <div className="py-2 text-sm whitespace-pre-line">
                    {item?.content}
                </div>

                {canManageAnnouncements && item && (
                    <DialogFooter className="flex-row gap-2 sm:justify-between">
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={onTogglePin}
                            >
                                {item.pinned ? (
                                    <>
                                        <PinOff className="size-4 shrink-0" />
                                        Odepnij
                                    </>
                                ) : (
                                    <>
                                        <Pin className="size-4 shrink-0" />
                                        Przypnij
                                    </>
                                )}
                            </Button>

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={onEdit}
                            >
                                <Pencil className="size-4 shrink-0" />
                                Edytuj
                            </Button>
                        </div>

                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={onDelete}
                        >
                            <Trash2 className="size-4 shrink-0" />
                            Usuń
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
};
