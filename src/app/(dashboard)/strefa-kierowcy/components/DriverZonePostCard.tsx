import Link from 'next/link';

import { ArrowUpRight, CalendarDays, MapPin, UserRound } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';

import type { DriverZonePost } from '../lib/schemas';
import {
    getDriverZoneKindBadgeVariant,
    getDriverZoneKindIcon,
} from '../lib/utils';

interface DriverZonePostCardProps {
    post: DriverZonePost;
}

export const DriverZonePostCard = ({ post }: DriverZonePostCardProps) => {
    const Icon = getDriverZoneKindIcon(post.kind);
    const actionUrl = post.externalUrl || post.sourceUrl;

    return (
        <Card className="h-full">
            <CardHeader className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <BgIcon icon={Icon} color="gray" />
                    <Badge variant={getDriverZoneKindBadgeVariant(post.kind)}>
                        {post.kindLabel}
                    </Badge>
                </div>

                <div className="space-y-2">
                    <h3 className="text-lg font-bold text-balance">
                        {post.title}
                    </h3>
                    <p className="text-muted-foreground line-clamp-3 text-sm">
                        {post.excerpt}
                    </p>
                </div>
            </CardHeader>

            <CardContent className="space-y-4">
                <div className="text-muted-foreground space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                        <UserRound
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>{post.organizationName || post.authorName}</span>
                    </div>

                    {post.city && (
                        <div className="flex items-center gap-2">
                            <MapPin
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{post.city}</span>
                        </div>
                    )}

                    <div className="flex items-center gap-2">
                        <CalendarDays
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>
                            {formatDate(post.publishedAt, { long: true })}
                        </span>
                    </div>
                </div>

                <p className="text-sm">{post.content}</p>

                {post.sourceLabel && (
                    <p className="text-muted-foreground text-xs">
                        Źródło: {post.sourceLabel}
                    </p>
                )}

                {actionUrl && (
                    <Button asChild variant="outline" size="sm">
                        <Link href={actionUrl} target="_blank" rel="noreferrer">
                            {post.externalUrl
                                ? 'Zobacz szczegóły'
                                : 'Zobacz źródło'}
                            <ArrowUpRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                )}
            </CardContent>
        </Card>
    );
};
