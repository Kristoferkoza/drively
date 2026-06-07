import Link from 'next/link';

import {
    ArrowUpRight,
    CalendarClock,
    CalendarDays,
    LinkIcon,
    MapPin,
    UserRound,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import { formatDate } from '@/lib/formatters/date';

import type { DriverZonePost } from '../lib/schemas';
import {
    getDriverZoneKindBadgeVariant,
    getDriverZonePostExternalActionLabel,
} from '../lib/utils';

interface DriverZonePostDetailsProps {
    post: DriverZonePost;
}

export const DriverZonePostDetails = ({ post }: DriverZonePostDetailsProps) => {
    const paragraphs = post.content
        .split('\n')
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);
    const displayAuthor = post.organizationName || post.authorName;

    return (
        <Card>
            <CardHeader className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={getDriverZoneKindBadgeVariant(post.kind)}>
                        {post.kindLabel}
                    </Badge>

                    {post.licenseCategory && (
                        <Badge variant="secondary">
                            Kat. {post.licenseCategory}
                        </Badge>
                    )}

                    {post.city && <Badge>{post.city}</Badge>}

                    {post.tags.map((tag) => (
                        <Badge key={tag.value} variant="secondary">
                            {tag.label}
                        </Badge>
                    ))}
                </div>

                <p className="text-muted-foreground max-w-3xl text-sm text-balance">
                    {post.excerpt}
                </p>
            </CardHeader>

            <CardContent className="space-y-6">
                <div className="text-muted-foreground grid gap-3 text-sm md:grid-cols-3">
                    <div className="flex items-center gap-2">
                        <UserRound
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>{displayAuthor}</span>
                    </div>

                    <div className="flex items-center gap-2">
                        <CalendarDays
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>
                            {formatDate(post.publishedAt, { long: true })}
                        </span>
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

                    {post.kind === 'JOB_OFFER' && post.expiresAt && (
                        <div className="flex items-center gap-2">
                            <CalendarClock
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>
                                Ważna do {formatDate(post.expiresAt)}
                            </span>
                        </div>
                    )}
                </div>

                <Separator />

                <div className="space-y-4 text-sm leading-7 md:text-base">
                    {paragraphs.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                    ))}
                </div>

                {(post.sourceLabel || post.sourceUrl || post.externalUrl) && (
                    <div className="bg-muted/40 space-y-4 rounded-lg border p-4">
                        {post.sourceLabel && (
                            <div className="text-muted-foreground flex items-center gap-2 text-sm">
                                <LinkIcon
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>Źródło: {post.sourceLabel}</span>
                            </div>
                        )}

                        <div className="flex flex-wrap gap-2">
                            {post.externalUrl && (
                                <Button asChild>
                                    <Link
                                        href={post.externalUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        {getDriverZonePostExternalActionLabel(
                                            post,
                                        )}
                                        <ArrowUpRight
                                            className="size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </Button>
                            )}

                            {post.sourceUrl && (
                                <Button asChild variant="outline">
                                    <Link
                                        href={post.sourceUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        Zobacz źródło
                                        <ArrowUpRight
                                            className="size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
