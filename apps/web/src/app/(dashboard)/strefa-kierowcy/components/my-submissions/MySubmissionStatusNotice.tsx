import { IconText } from '@/components/IconText';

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
        <IconText
            icon={Icon}
            align="start"
            className="rounded-lg border p-4 text-sm"
        >
            <div className="space-y-1">
                <p className="font-bold">{submission.statusLabel}</p>
                <p className="text-muted-foreground leading-6">
                    {getMySubmissionStatusDescription(submission)}
                </p>
            </div>
        </IconText>
    );
};
