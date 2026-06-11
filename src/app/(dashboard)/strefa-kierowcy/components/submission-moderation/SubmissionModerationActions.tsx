import { ArchiveX, CheckCircle2, PencilLine } from 'lucide-react';

import { Separator } from '@/components/ui/separator';

import { SubmissionModerationActionForm } from './SubmissionModerationActionForm';

interface SubmissionModerationActionsProps {
    postUuid: string;
}

const PUBLISH_SUBMISSION_DESCRIPTION =
    'Zweryfikuj zgłoszenie i opublikuj wpis w odpowiedniej sekcji.';
const REQUEST_CHANGES_SUBMISSION_DESCRIPTION =
    'Oddaj zgłoszenie autorowi z konkretną listą poprawek przed publikacją.';
const REJECT_SUBMISSION_DESCRIPTION =
    'Odrzuć zgłoszenie, zapisując powód i krótką notatkę dla historii moderacji.';

export const SubmissionModerationActions = ({
    postUuid,
}: SubmissionModerationActionsProps) => (
    <>
        <Separator />

        <div className="grid gap-4 xl:grid-cols-3">
            <SubmissionModerationActionForm
                postUuid={postUuid}
                action="PUBLISH"
                label="Opublikuj wpis"
                description={PUBLISH_SUBMISSION_DESCRIPTION}
                icon={CheckCircle2}
                variant="default"
            />
            <SubmissionModerationActionForm
                postUuid={postUuid}
                action="REQUEST_CHANGES"
                label="Poproś o poprawki"
                description={REQUEST_CHANGES_SUBMISSION_DESCRIPTION}
                icon={PencilLine}
                variant="outline"
                requiresNote
            />
            <SubmissionModerationActionForm
                postUuid={postUuid}
                action="REJECT"
                label="Odrzuć zgłoszenie"
                description={REJECT_SUBMISSION_DESCRIPTION}
                icon={ArchiveX}
                variant="destructive"
                requiresRejectionReason
            />
        </div>
    </>
);
