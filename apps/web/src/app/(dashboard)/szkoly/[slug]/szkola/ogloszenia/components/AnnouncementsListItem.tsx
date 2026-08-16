'use client';

import { Calendar, Pin, User } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';

import type { Announcement } from '../lib/schemas';

export const AnnouncementsListItem = ({
    item,
    onClick,
}: {
    item: Announcement;
    onClick(): void;
}) => (
    // The click target stays a button; the surface comes from the shared Card,
    // so the announcement gets the card radius and the border-only hover
    // instead of a hand-rolled box with a fill change.
    <Card variant="interactive" className="p-0">
        <CardContent className="p-0">
            <button
                type="button"
                onClick={onClick}
                className="focus-visible:focus-ring w-full rounded-lg p-4 text-left"
            >
                <div className="flex items-start gap-2">
                    <div className="space-y-2">
                        {item.pinned ? (
                            <IconText icon={Pin} iconTone="danger" size="sm">
                                <h3 className="text-foreground font-bold">
                                    {item.title}
                                    {/* Pinning is what puts an older notice
                                        above a newer one, and the pin icon is
                                        decorative, so the reason was invisible
                                        to a screen reader. */}
                                    <span className="sr-only">
                                        {' '}
                                        (przypięte na górze listy)
                                    </span>
                                </h3>
                            </IconText>
                        ) : (
                            <h3 className="text-foreground font-bold">
                                {item.title}
                            </h3>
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
        </CardContent>
    </Card>
);
