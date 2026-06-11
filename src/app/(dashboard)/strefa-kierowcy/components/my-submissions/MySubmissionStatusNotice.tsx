import type { DriverZoneModerationSubmission } from '../../lib/schemas';
import {
    getMySubmissionStatusDescription,
    getMySubmissionStatusIcon,
} from './mySubmissionHelpers';

interface MySubmissionStatusNoticeProps {
    submission: DriverZoneModerationSubmission;
}

export const MySubmissionStatusNotice = ({
    submission,
}: MySubmissionStatusNoticeProps) => {
    const Icon = getMySubmissionStatusIcon(submission.status);

    return (
        <div className="flex gap-3 rounded-lg border p-4 text-sm">
            <Icon
                className="text-muted-foreground mt-0.5 size-5 shrink-0"
                aria-hidden="true"
            />
            <div className="space-y-1">
                <p className="font-bold">{submission.statusLabel}</p>
                <p className="text-muted-foreground leading-6">
                    {getMySubmissionStatusDescription(submission)}
                </p>
            </div>
        </div>
    );
};
