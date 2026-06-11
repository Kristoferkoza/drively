import { Badge } from '@/components/ui/badge';

import { formatDate } from '@/lib/formatters/date';

import type { DriverZoneModerationPost } from '../../lib/schemas';

interface ReportModerationReportsListProps {
    reports: DriverZoneModerationPost['latestReports'];
}

export const ReportModerationReportsList = ({
    reports,
}: ReportModerationReportsListProps) => (
    <div className="grid gap-3 md:grid-cols-2">
        {reports.map((report) => (
            <div
                key={[report.userEmail, report.updatedAt].join('-')}
                className="bg-muted/40 space-y-2 rounded-lg border p-3 text-sm"
            >
                <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="destructive">{report.reasonLabel}</Badge>
                    <span className="text-muted-foreground">
                        {formatDate(report.updatedAt)}
                    </span>
                </div>
                <p className="text-muted-foreground">{report.userEmail}</p>
                {report.note && <p>{report.note}</p>}
            </div>
        ))}
    </div>
);
