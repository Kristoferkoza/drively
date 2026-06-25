'use client';

import { Calendar, Pin, User } from 'lucide-react';

import { IconText } from '@/components/IconText';

import { formatDate } from '@/lib/formatters/date';

import type { Announcement } from '../lib/schemas';

export const AnnouncementsListItem = ({
    item,
    onClick,
}: {
    item: Announcement;
    onClick(): void;
}) => (
    <button
        type="button"
        onClick={onClick}
        className="hover:bg-muted/50 border-border hover:border-primary bg-card w-full rounded-md border p-4 text-left transition-colors"
    >
        <div className="flex items-start gap-2">
            <div className="space-y-2">
                {item.pinned ? (
                    <IconText icon={Pin} iconTone="danger" size="sm">
                        <h3 className="text-foreground font-bold">
                            {item.title}
                        </h3>
                    </IconText>
                ) : (
                    <h3 className="text-foreground font-bold">{item.title}</h3>
                )}

                <p className="line-clamp-2 text-xs">{item.content}</p>

                <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <IconText as="span" icon={Calendar} size="xs">
                        {formatDate(item.date)}
                    </IconText>

                    <IconText as="span" icon={User} size="xs">
                        {item.authorName}
                    </IconText>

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
