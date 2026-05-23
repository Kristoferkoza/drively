import { Wallet } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { WorkInProgress } from '@/components/WorkInProgress';
import { getSchoolAccessOrNotFound } from '../lib/access';

export default async function FinancePage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    await getSchoolAccessOrNotFound(uuid, { requireAny: ['canViewFinances'] });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Finanse"
                icon={Wallet}
                iconColor="purple"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            <WorkInProgress />
        </div>
    );
}
