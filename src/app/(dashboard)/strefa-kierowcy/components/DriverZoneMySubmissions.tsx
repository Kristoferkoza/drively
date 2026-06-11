import type { DriverZoneModerationSubmission } from '../lib/schemas';
import { MySubmissionCard } from './my-submissions/MySubmissionCard';
import { MySubmissionsEmptyState } from './my-submissions/MySubmissionsEmptyState';

interface DriverZoneMySubmissionsProps {
    submissions: DriverZoneModerationSubmission[];
}

export const DriverZoneMySubmissions = ({
    submissions,
}: DriverZoneMySubmissionsProps) => {
    if (submissions.length === 0) {
        return <MySubmissionsEmptyState />;
    }

    return (
        <div className="space-y-4">
            {submissions.map((submission) => (
                <MySubmissionCard
                    key={submission.uuid}
                    submission={submission}
                />
            ))}
        </div>
    );
};
