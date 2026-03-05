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
            className="bg-muted/50 hover:bg-muted/80 rounded-md p-4 text-left transition-colors"
        >
            <div className="flex items-start gap-2">
                {item.pinned && (
                    <Pin
                        className="text-destructive mt-1 size-4 shrink-0"
                        aria-hidden="true"
                    />
                )}

                <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                        <strong className="truncate">{item.title}</strong>
                        <span className="text-muted-foreground shrink-0 text-sm">
                            {formatDate(item.date)}
                        </span>
                    </div>

                    <p className="text-muted-foreground line-clamp-2 text-xs">
                        {item.content}
                    </p>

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
