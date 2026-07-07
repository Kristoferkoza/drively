import Link from 'next/link';

import {
    ArrowUpRight,
    GraduationCap,
    MessageCircle,
    ShieldCheck,
    Star,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { formatRating } from '@/lib/formatters/number';
import { publicRoutes } from '@/lib/routes';
import { formatReviewsCount } from '@/utils/reviewHelper';

import type { PublicCityFeaturedSchool } from '../../lib/schemas';

interface FeaturedSchoolCardProps {
    citySlug: string;
    school: PublicCityFeaturedSchool;
}

export const FeaturedSchoolCard = ({
    citySlug,
    school,
}: FeaturedSchoolCardProps) => {
    const href = publicRoutes.school.format({
        citySlug,
        schoolSlug: school.slug,
    });
    const rating = school.rating ?? 0;
    const canShowRating = rating > 0;
    const canShowReviewCount = school.reviewCount > 0;

    return (
        <li>
            <Link
                href={href}
                className="border-border bg-card hover:border-primary/40 hover:bg-muted/40 focus-visible:ring-primary group flex items-start gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
                <div className="bg-primary/10 text-primary mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg">
                    <GraduationCap className="size-4" aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                        <h4 className="text-foreground group-hover:text-primary line-clamp-2 text-sm leading-5 font-bold transition-colors">
                            {school.name}
                        </h4>
                        <ArrowUpRight
                            className="text-muted-foreground group-hover:text-primary mt-0.5 size-4 shrink-0 transition-colors"
                            aria-hidden="true"
                        />
                    </div>

                    <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        {canShowRating && (
                            <span className="text-foreground inline-flex items-center gap-1 font-medium">
                                <Star
                                    className="size-3 fill-yellow-500 text-yellow-500"
                                    aria-hidden="true"
                                />
                                {formatRating(rating)}/5
                            </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                            <MessageCircle
                                className="size-3.5"
                                aria-hidden="true"
                            />
                            {canShowReviewCount
                                ? formatReviewsCount(school.reviewCount)
                                : 'Brak opinii'}
                        </span>
                        {school.isRegistryVerified && (
                            <Badge
                                variant="success"
                                icon={ShieldCheck}
                                className="h-5 px-1.5 text-[10px]"
                            >
                                Zweryfikowany
                            </Badge>
                        )}
                    </div>
                </div>
            </Link>
        </li>
    );
};
