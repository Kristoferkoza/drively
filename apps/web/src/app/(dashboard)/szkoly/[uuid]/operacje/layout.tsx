import { notFound } from 'next/navigation';

import { ClipboardList } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';

import { SchoolOperationsTabs } from '../_shared/components/SchoolAreaTabs';
import { canAccessSchoolOperations } from '../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../lib/access';

const SchoolOperationsLayout = async ({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const { schoolDetails } = await getSchoolAccessOrNotFound(uuid);

    if (!canAccessSchoolOperations(schoolDetails.permissions)) notFound();

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Operacje"
                description="Sprawy wymagające reakcji w codziennej pracy szkoły"
                icon={ClipboardList}
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do centrum szkoły"
            />

            <SchoolOperationsTabs
                schoolUuid={schoolDetails.uuid}
                permissions={schoolDetails.permissions}
            >
                {children}
            </SchoolOperationsTabs>
        </div>
    );
};

export default SchoolOperationsLayout;
