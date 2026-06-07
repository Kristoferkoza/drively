import Link from 'next/link';

import {
    ArrowRight,
    Banknote,
    Briefcase,
    CalendarClock,
    CalendarDays,
    MapPin,
    Route,
    Star,
    UserRound,
} from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';

import type { DriverZonePost } from '../lib/schemas';
import { CompletedMaterialButton } from './CompletedMaterialButton';
import { SavedJobOfferButton } from './SavedJobOfferButton';
import { SavedMaterialButton } from './SavedMaterialButton';

import {
    getDriverZoneKindBadgeVariant,
    getDriverZoneKindIcon,
    getDriverZonePostDetailsHref,
} from '../lib/utils';

interface DriverZonePostCardProps {
    post: DriverZonePost;
}

export const DriverZonePostCard = ({ post }: DriverZonePostCardProps) => {
    const Icon = getDriverZoneKindIcon(post.kind);
    const detailsHref = getDriverZonePostDetailsHref(post);
    const displayTags = post.tags.slice(0, 3);
    const jobOfferType = post.jobOfferTypeLabel || post.jobOfferType;
    const workMode = post.jobWorkModeLabel || post.jobWorkMode;
    const experienceLevel =
        post.jobExperienceLevelLabel || post.jobExperienceLevel;
    const workSummary = [workMode, post.jobWorkSystem, experienceLevel]
        .filter(Boolean)
        .join(' · ');
    const ratingLabel = `${post.ratingAverage.toFixed(1)} (${post.ratingCount})`;

    return (
        <Card className="h-full">
            <CardHeader className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <BgIcon icon={Icon} color="gray" />
                    <div className="flex flex-wrap justify-end gap-2">
                        {post.isFeatured && <Badge>Polecane</Badge>}
                        <Badge
                            variant={getDriverZoneKindBadgeVariant(post.kind)}
                        >
                            {post.kindLabel}
                        </Badge>
                    </div>
                </div>

                <div className="space-y-2">
                    <h3 className="text-lg font-bold text-balance">
                        {post.title}
                    </h3>
                    <p className="text-muted-foreground line-clamp-3 text-sm">
                        {post.excerpt}
                    </p>
                </div>

                {(post.licenseCategory || displayTags.length > 0) && (
                    <div className="flex flex-wrap gap-2">
                        {post.licenseCategory && (
                            <Badge variant="secondary">
                                Kat. {post.licenseCategory}
                            </Badge>
                        )}

                        {displayTags.map((tag) => (
                            <Badge key={tag.value} variant="secondary">
                                {tag.label}
                            </Badge>
                        ))}
                    </div>
                )}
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

                    {post.kind === 'EDUCATIONAL_MATERIAL' &&
                        post.ratingCount > 0 && (
                            <div className="flex items-center gap-2">
                                <Star
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>Ocena {ratingLabel}</span>
                            </div>
                        )}

                    {post.kind === 'JOB_OFFER' && jobOfferType && (
                        <div className="flex items-center gap-2">
                            <Briefcase
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{jobOfferType}</span>
                        </div>
                    )}

                    {post.kind === 'JOB_OFFER' && post.jobSalary && (
                        <div className="flex items-center gap-2">
                            <Banknote
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{post.jobSalary}</span>
                        </div>
                    )}

                    {post.kind === 'JOB_OFFER' && workSummary && (
                        <div className="flex items-center gap-2">
                            <Route
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{workSummary}</span>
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

                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href={detailsHref}>
                            Czytaj więcej
                            <ArrowRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>

                    {post.kind === 'EDUCATIONAL_MATERIAL' && (
                        <>
                            <SavedMaterialButton
                                postUuid={post.uuid}
                                isSaved={post.isSaved}
                            />
                            <CompletedMaterialButton
                                postUuid={post.uuid}
                                isCompleted={post.isCompleted}
                            />
                        </>
                    )}

                    {post.kind === 'JOB_OFFER' && (
                        <SavedJobOfferButton
                            postUuid={post.uuid}
                            isSaved={post.isSaved}
                        />
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
