import {
    BadgeCheck,
    BookOpenCheck,
    Gauge,
    GraduationCap,
    Route,
    School,
    Target,
    TimerReset,
} from 'lucide-react';

import { Heading } from '@/components/Heading';

import type { DriverZonePost } from '../../lib/schemas';
import { DriverZoneDetailInfoItem } from './DriverZoneDetailInfoItem';

interface EducationalMaterialStructuredDetailsProps {
    post: DriverZonePost;
}

export const EducationalMaterialStructuredDetails = ({
    post,
}: EducationalMaterialStructuredDetailsProps) => {
    if (post.kind !== 'EDUCATIONAL_MATERIAL') return null;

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
        post.authorBio ||
        post.authorVerificationStatusLabel ||
        post.authorPublishedMaterialsCount > 0,
    );

    if (
        learningDetails.length === 0 &&
        !post.learningGoal &&
        !post.practiceTasks &&
        !post.recommendedAfterProblem &&
        !hasAuthorProfile
    ) {
        return null;
    }

    return (
        <div className="grid gap-4 md:grid-cols-2">
            {learningDetails.length > 0 && (
                <div className="bg-muted/40 space-y-3 rounded-md border p-4">
                    <Heading level={2} size="sm">
                        Szczegóły materiału
                    </Heading>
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
                    </div>
                </div>
            )}

            {(post.learningGoal ||
                post.practiceTasks ||
                post.recommendedAfterProblem) && (
                <div className="bg-muted/40 space-y-3 rounded-md border p-4 md:col-span-2">
                    <Heading level={2} size="sm">
                        Efekt po materiale
                    </Heading>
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
                <div className="bg-muted/40 space-y-3 rounded-md border p-4">
                    <Heading level={2} size="sm">
                        Profil autora
                    </Heading>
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
                    </div>
                </div>
            )}
        </div>
    );
};
