import { Wallet } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { WorkInProgress } from '@/components/WorkInProgress';

export default async function FinancePage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    // TODO: podmień na realne uprawnienia
    // const canManageFinance = true;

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
