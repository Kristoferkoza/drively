import { formatDate } from '@/lib/formatters/date';

import type { DriverZoneModerationSubmission } from '../../lib/schemas';
import { getDriverZoneMaterialPriceSummary } from '../../lib/utils';
import { SubmissionModerationField } from './SubmissionModerationField';

interface SubmissionModerationDetailsGridProps {
    post: DriverZoneModerationSubmission;
}

export const SubmissionModerationDetailsGrid = ({
    post,
}: SubmissionModerationDetailsGridProps) => {
    return (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <SubmissionModerationField
                label="Organizacja"
                value={post.organizationName}
            />
            <SubmissionModerationField label="Miasto" value={post.city} />
            <SubmissionModerationField
                label="Kategoria prawa jazdy"
                value={post.licenseCategory}
            />
            <SubmissionModerationField
                label="Aktualność treści"
                value={post.contentFreshnessStatusLabel}
            />
            <SubmissionModerationField
                label="Notatka o aktualności"
                value={post.contentFreshnessNote}
            />
            <SubmissionModerationField
                label="Ostatnia weryfikacja treści"
                value={
                    post.contentLastReviewedAt
                        ? formatDate(post.contentLastReviewedAt)
                        : null
                }
            />
            <SubmissionModerationField
                label="Typ materiału"
                value={post.materialTypeLabel}
            />
            <SubmissionModerationField
                label="Temat nauki"
                value={post.learningCategoryLabel}
            />
            <SubmissionModerationField
                label="Etap kursu"
                value={post.courseStageLabel}
            />
            <SubmissionModerationField
                label="Poziom materiału"
                value={post.materialDifficultyLevelLabel}
            />
            <SubmissionModerationField
                label="Czas przerobienia"
                value={
                    post.estimatedLearningMinutes
                        ? `${post.estimatedLearningMinutes} min`
                        : null
                }
            />
            <SubmissionModerationField
                label="Cel materiału"
                value={post.learningGoal}
            />
            <SubmissionModerationField
                label="Polecaj po problemie"
                value={post.recommendedAfterProblem}
            />
            <SubmissionModerationField
                label="Dostępność"
                value={getDriverZoneMaterialPriceSummary(post)}
            />
            <SubmissionModerationField
                label="Oznaczenie komercyjne"
                value={post.commercialLabelLabel}
            />
            <SubmissionModerationField
                label="Rola autora"
                value={post.authorRole}
            />
            <SubmissionModerationField
                label="Miasto autora"
                value={post.authorCity}
            />
            <SubmissionModerationField
                label="Szkoła autora"
                value={post.authorSchoolName}
            />
            <SubmissionModerationField
                label="Weryfikacja autora"
                value={post.authorVerificationStatusLabel}
            />
            <SubmissionModerationField
                label="E-mail kontaktowy"
                value={post.contactEmail}
            />
            <SubmissionModerationField
                label="Telefon kontaktowy"
                value={post.contactPhone}
            />
        </div>
    );
};
