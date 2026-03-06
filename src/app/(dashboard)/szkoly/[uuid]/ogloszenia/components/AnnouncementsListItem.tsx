'use client';

import { Calendar, Pin, User } from 'lucide-react';

import { formatDate } from '@/utils/date';

import type { Announcement } from '../lib/schemas';

export const AnnouncementsListItem = ({
    item,
    onClick,
}: {
    item: Announcement;
    onClick(): void;
}) => {
    return (
        <button
            type="button"
            onClick={onClick}
            className="hover:bg-muted/50 border-border hover:border-primary rounded-md border bg-white p-4 text-left transition-colors"
        >
            <div className="flex items-start gap-2">
                {item.pinned && (
                    <Pin
                        className="text-destructive mt-1 size-4 shrink-0"
                        aria-hidden="true"
                    />
                )}

                <div className="space-y-2">
                    <h3 className="font-bold text-gray-950">{item.title}</h3>

                    <p className="line-clamp-2 text-xs">{item.content}</p>

                    <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span className="inline-flex items-center gap-1">
                            <Calendar
                                className="size-3 shrink-0"
                                aria-hidden="true"
                            />
                            {formatDate(item.date)}
                        </span>

                        <span className="inline-flex items-center gap-1">
                            <User
                                className="size-3 shrink-0"
                                aria-hidden="true"
                            />
                            {item.authorName}
                        </span>

                        {item.editedAt && (
                            <span className="italic">
                                edytowano {formatDate(item.editedAt)}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </button>
    );
};
