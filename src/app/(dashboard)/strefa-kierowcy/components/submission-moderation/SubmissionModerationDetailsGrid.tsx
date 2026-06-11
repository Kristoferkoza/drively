import { formatDate } from '@/lib/formatters/date';

import type { DriverZoneModerationSubmission } from '../../lib/schemas';
import { getDriverZoneMaterialPriceSummary } from '../../lib/utils';

import {
    getBooleanLabel,
    getSubmissionSalaryRangeLabel,
} from './helpers';
import { SubmissionModerationField } from './SubmissionModerationField';

interface SubmissionModerationDetailsGridProps {
    post: DriverZoneModerationSubmission;
}

export const SubmissionModerationDetailsGrid = ({
    post,
}: SubmissionModerationDetailsGridProps) => {
    const applicationDeadline = post.jobApplicationDeadline
        ? formatDate(post.jobApplicationDeadline)
        : null;

    return (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <SubmissionModerationField
                label="Organizacja"
                value={post.organizationName}
            />
            <SubmissionModerationField
                label="Status firmy"
                value={post.employerVerificationStatusLabel}
            />
            <SubmissionModerationField
                label="Strona firmy"
                value={post.employerWebsiteUrl}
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
                label="Typ pracy"
                value={post.jobOfferTypeLabel}
            />
            <SubmissionModerationField
                label="Typ umowy"
                value={post.jobContractTypeLabel}
            />
            <SubmissionModerationField
                label="Tryb pracy"
                value={post.jobWorkModeLabel}
            />
            <SubmissionModerationField
                label="System pracy"
                value={post.jobWorkSystem}
            />
            <SubmissionModerationField
                label="Doświadczenie"
                value={post.jobExperienceLevelLabel}
            />
            <SubmissionModerationField
                label="Wynagrodzenie"
                value={post.jobSalary}
            />
            <SubmissionModerationField
                label="Zakres wynagrodzenia"
                value={getSubmissionSalaryRangeLabel(post)}
            />
            <SubmissionModerationField
                label="Termin aplikowania"
                value={applicationDeadline}
            />
            <SubmissionModerationField
                label="Zdalna rekrutacja"
                value={
                    post.kind === 'JOB_OFFER'
                        ? getBooleanLabel(post.isRemoteRecruitment)
                        : null
                }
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
