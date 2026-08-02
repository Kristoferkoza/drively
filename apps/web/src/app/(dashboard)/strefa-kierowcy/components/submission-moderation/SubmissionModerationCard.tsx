import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';

import type { DriverZoneModerationSubmission } from '../../lib/schemas';
import { DriverZoneSubmissionStatusHistory } from '../DriverZoneSubmissionStatusHistory';
import { SubmissionDraftRevisionForm } from './SubmissionDraftRevisionForm';
import { SubmissionModerationActions } from './SubmissionModerationActions';
import { SubmissionModerationBadges } from './SubmissionModerationBadges';
import { SubmissionModerationContentPreview } from './SubmissionModerationContentPreview';
import { SubmissionModerationDetailsGrid } from './SubmissionModerationDetailsGrid';
import { SubmissionModerationLinkActions } from './SubmissionModerationLinkActions';
import { SubmissionModerationTextSection } from './SubmissionModerationTextSection';

interface SubmissionModerationCardProps {
    post: DriverZoneModerationSubmission;
}

export const SubmissionModerationCard = ({
    post,
}: SubmissionModerationCardProps) => {
    const displayAuthor = post.organizationName || post.authorName;

    return (
        <Card>
            <CardHeader className="space-y-4">
                <SubmissionModerationBadges post={post} />

                <div className="space-y-2">
                    <h2 className="text-xl font-bold text-balance">
                        {post.title}
                    </h2>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        {post.excerpt}
                    </p>
                    <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        <span>Autor: {displayAuthor}</span>
                        {post.authorEmail && (
                            <span>E-mail: {post.authorEmail}</span>
                        )}
                        <span>Zgłoszono: {formatDate(post.createdAt)}</span>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="space-y-5">
                <SubmissionModerationContentPreview content={post.content} />
                <SubmissionModerationDetailsGrid post={post} />
                <SubmissionModerationLinkActions post={post} />
                <DriverZoneSubmissionStatusHistory items={post.statusHistory} />

                <SubmissionModerationTextSection
                    title="Zadania po materiale"
                    content={post.practiceTasks}
                />
                <SubmissionModerationTextSection
                    title="Opis autora"
                    content={post.authorBio}
                />
                <SubmissionModerationTextSection
                    title="Opis firmy"
                    content={post.employerDescription}
                />
                <SubmissionModerationTextSection
                    title="Benefity"
                    content={post.jobBenefits}
                />

                {(post.jobRequirements || post.jobResponsibilities) && (
                    <div className="grid gap-4 lg:grid-cols-2">
                        <SubmissionModerationTextSection
                            title="Wymagania"
                            content={post.jobRequirements}
                        />
                        <SubmissionModerationTextSection
                            title="Obowiązki"
                            content={post.jobResponsibilities}
                        />
                    </div>
                )}

                {post.isEditorialDraft && (
                    <SubmissionDraftRevisionForm post={post} />
                )}

                <SubmissionModerationActions postUuid={post.uuid} />
            </CardContent>
        </Card>
    );
};
