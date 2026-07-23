import { notFound } from 'next/navigation';

import { ClipboardList } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { SchoolOperationsTabs } from '../_shared/components/SchoolAreaTabs';
import { canAccessOperationsHub } from '../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../lib/access';

const SchoolOperationsLayout = async ({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const { schoolDetails } = await getSchoolAccessOrNotFound(slug);

    if (!canAccessOperationsHub(schoolDetails)) notFound();

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Operacje"
                description="Sprawy wymagające reakcji w codziennej pracy szkoły"
                icon={ClipboardList}
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do centrum szkoły"
            />

            <SchoolOperationsTabs
                schoolSlug={slug}
                policy={toSchoolPolicy(schoolDetails)}
            >
                {children}
            </SchoolOperationsTabs>
        </div>
    );
};

export default SchoolOperationsLayout;
