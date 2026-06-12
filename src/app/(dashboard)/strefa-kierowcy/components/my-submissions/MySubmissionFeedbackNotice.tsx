import type { DriverZoneModerationSubmission } from '../../lib/schemas';

interface MySubmissionFeedbackNoticeProps {
    submission: DriverZoneModerationSubmission;
}

export const MySubmissionFeedbackNotice = ({
    submission,
}: MySubmissionFeedbackNoticeProps) => {
    const shouldShowFeedback =
        submission.status === 'REJECTED' ||
        submission.status === 'CHANGES_REQUESTED';

    if (!shouldShowFeedback) return null;

    return (
        <div className="space-y-2 rounded-lg border p-4 text-sm">
            <h3 className="font-bold">
                {submission.status === 'CHANGES_REQUESTED'
                    ? 'Co poprawić?'
                    : 'Powód odrzucenia'}
            </h3>
            <p className="text-muted-foreground leading-6">
                {submission.status === 'CHANGES_REQUESTED'
                    ? 'Moderator zostawił wskazówki do poprawy zgłoszenia.'
                    : submission.rejectionReasonLabel ||
                      'Moderator nie wybrał strukturalnego powodu.'}
            </p>
            {submission.moderationNote && (
                <p className="text-muted-foreground leading-6 whitespace-pre-line">
                    {submission.moderationNote}
                </p>
            )}
        </div>
    );
};
