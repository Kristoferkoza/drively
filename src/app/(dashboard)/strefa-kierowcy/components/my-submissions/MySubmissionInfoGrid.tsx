import { formatDate } from '@/lib/formatters/date';

import type { DriverZoneModerationSubmission } from '../../lib/schemas';

interface MySubmissionInfoGridProps {
    submission: DriverZoneModerationSubmission;
}

export const MySubmissionInfoGrid = ({
    submission,
}: MySubmissionInfoGridProps) => {
    const items = [
        { label: 'Zgłoszono', value: formatDate(submission.createdAt) },
        { label: 'Ostatnia zmiana', value: formatDate(submission.updatedAt) },
        { label: 'Status', value: submission.statusLabel },
        ...(submission.kind === 'JOB_OFFER' && submission.expiresAt
            ? [{ label: 'Ważna do', value: formatDate(submission.expiresAt) }]
            : []),
    ];

    return (
        <div className="grid gap-3 md:grid-cols-4">
            {items.map((item) => (
                <div key={item.label} className="rounded-lg border p-3 text-sm">
                    <p className="text-muted-foreground">{item.label}</p>
                    <p className="font-bold">{item.value}</p>
                </div>
            ))}
        </div>
    );
};
