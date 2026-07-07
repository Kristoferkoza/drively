import Link from 'next/link';

import { ArrowUpRight, ShieldCheck, Star } from 'lucide-react';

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
                className="border-border bg-card hover:border-primary/40 hover:bg-muted/40 focus-visible:ring-primary group flex min-h-24 flex-col justify-between gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                        <h4 className="text-foreground group-hover:text-primary line-clamp-2 text-sm leading-5 font-bold transition-colors">
                            {school.name}
                        </h4>
                        <p className="text-muted-foreground text-xs">
                            {canShowReviewCount
                                ? formatReviewsCount(school.reviewCount)
                                : 'Brak opinii'}
                        </p>
                    </div>

                    <ArrowUpRight
                        className="text-muted-foreground group-hover:text-primary size-4 shrink-0 transition-colors"
                        aria-hidden="true"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {canShowRating && (
                        <Badge showIcon={false} className="gap-1">
                            <Star
                                className="size-3 fill-yellow-500 text-yellow-500"
                                aria-hidden="true"
                            />
                            {formatRating(rating)}/5
                        </Badge>
                    )}
                    {school.isRegistryVerified && (
                        <Badge
                            variant="success"
                            icon={ShieldCheck}
                            className="max-w-full"
                        >
                            Zweryfikowany
                        </Badge>
                    )}
                </div>
            </Link>
        </li>
    );
};
