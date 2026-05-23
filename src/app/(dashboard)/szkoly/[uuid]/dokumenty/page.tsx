import { FileText } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { WorkInProgress } from '@/components/WorkInProgress';
import { getSchoolAccessOrNotFound } from '../lib/access';

export default async function ReportsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    await getSchoolAccessOrNotFound(uuid, { requireAny: ['canViewReports'] });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Raporty i dokumenty"
                icon={FileText}
                iconColor="green"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            <WorkInProgress />
        </div>
    );
}
