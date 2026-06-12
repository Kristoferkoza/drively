import Link from 'next/link';

import {
    ArrowUpRight,
    BadgeCheck,
    BookOpenCheck,
    CircleDollarSign,
    Gauge,
    GraduationCap,
    Route,
    School,
    Target,
    TimerReset,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { DriverZonePost } from '../../lib/schemas';
import { getDriverZoneMaterialPriceSummary } from '../../lib/utils';
import { DriverZoneDetailInfoItem } from './DriverZoneDetailInfoItem';
import { getDriverZoneCtaRedirectHref } from './helpers';

interface EducationalMaterialStructuredDetailsProps {
    post: DriverZonePost;
}

export const EducationalMaterialStructuredDetails = ({
    post,
}: EducationalMaterialStructuredDetailsProps) => {
    if (post.kind !== 'EDUCATIONAL_MATERIAL') return null;

    const priceSummary = getDriverZoneMaterialPriceSummary(post);
    const learningDetails = [
        post.materialTypeLabel,
        post.learningCategoryLabel,
        post.courseStageLabel,
        post.materialDifficultyLevelLabel,
        post.materialDurationRangeLabel,
    ].filter(Boolean);
    const authorDetails = [
        post.authorRole,
        post.authorCity,
        post.authorSchoolName,
    ].filter(Boolean);
    const hasAuthorProfile = Boolean(
        authorDetails.length > 0 ||
            post.authorUrl ||
            post.authorBio ||
            post.authorVerificationStatusLabel ||
            post.authorPublishedMaterialsCount > 0,
    );

    if (
        learningDetails.length === 0 &&
        !priceSummary &&
        !post.learningGoal &&
        !post.practiceTasks &&
        !post.recommendedAfterProblem &&
        !hasAuthorProfile
    ) {
        return null;
    }

    return (
        <div className="grid gap-4 md:grid-cols-2">
            {(learningDetails.length > 0 || priceSummary) && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4">
                    <h2 className="text-base font-bold">Szczegóły materiału</h2>
                    <div className="text-muted-foreground space-y-3 text-sm">
                        {post.materialTypeLabel && (
                            <DriverZoneDetailInfoItem icon={BookOpenCheck}>
                                {post.materialTypeLabel}
                            </DriverZoneDetailInfoItem>
                        )}

                        {post.learningCategoryLabel && (
                            <DriverZoneDetailInfoItem icon={Route}>
                                {post.learningCategoryLabel}
                            </DriverZoneDetailInfoItem>
                        )}

                        {post.courseStageLabel && (
                            <DriverZoneDetailInfoItem icon={GraduationCap}>
                                {post.courseStageLabel}
                            </DriverZoneDetailInfoItem>
                        )}

                        {post.materialDifficultyLevelLabel && (
                            <DriverZoneDetailInfoItem icon={Gauge}>
                                {post.materialDifficultyLevelLabel}
                            </DriverZoneDetailInfoItem>
                        )}

                        {post.estimatedLearningMinutes && (
                            <DriverZoneDetailInfoItem icon={TimerReset}>
                                {post.estimatedLearningMinutes} min
                            </DriverZoneDetailInfoItem>
                        )}

                        {priceSummary && (
                            <DriverZoneDetailInfoItem icon={CircleDollarSign}>
                                {priceSummary}
                            </DriverZoneDetailInfoItem>
                        )}
                    </div>
                </div>
            )}

            {(post.learningGoal ||
                post.practiceTasks ||
                post.recommendedAfterProblem) && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4 md:col-span-2">
                    <h2 className="text-base font-bold">Efekt po materiale</h2>
                    <div className="text-muted-foreground grid gap-3 text-sm md:grid-cols-2">
                        {post.learningGoal && (
                            <DriverZoneDetailInfoItem icon={Target}>
                                {post.learningGoal}
                            </DriverZoneDetailInfoItem>
                        )}

                        {post.recommendedAfterProblem && (
                            <DriverZoneDetailInfoItem icon={Route}>
                                Pomaga przy: {post.recommendedAfterProblem}
                            </DriverZoneDetailInfoItem>
                        )}

                        {post.practiceTasks && (
                            <DriverZoneDetailInfoItem
                                icon={BookOpenCheck}
                                className="md:col-span-2"
                            >
                                {post.practiceTasks}
                            </DriverZoneDetailInfoItem>
                        )}
                    </div>
                </div>
            )}

            {hasAuthorProfile && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4">
                    <h2 className="text-base font-bold">Profil autora</h2>
                    <div className="text-muted-foreground space-y-3 text-sm leading-6">
                        {post.authorVerificationStatusLabel && (
                            <DriverZoneDetailInfoItem icon={BadgeCheck}>
                                {post.authorVerificationStatusLabel}
                            </DriverZoneDetailInfoItem>
                        )}

                        {authorDetails.length > 0 && (
                            <DriverZoneDetailInfoItem icon={School}>
                                {authorDetails.join(' · ')}
                            </DriverZoneDetailInfoItem>
                        )}

                        {post.authorPublishedMaterialsCount > 0 && (
                            <p className="wrap-break-word">
                                Opublikowane materiały autora:{' '}
                                {post.authorPublishedMaterialsCount}
                            </p>
                        )}

                        {post.authorBio && (
                            <p className="wrap-break-word">{post.authorBio}</p>
                        )}

                        {post.authorUrl && (
                            <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="h-auto min-h-9 w-full justify-start whitespace-normal text-left sm:w-auto"
                            >
                                <Link
                                    href={getDriverZoneCtaRedirectHref(
                                        post.uuid,
                                        'author',
                                    )}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <span className="min-w-0 wrap-break-word">
                                        Profil autora
                                    </span>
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
        </div>
    );
};
