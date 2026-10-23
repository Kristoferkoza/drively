import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import { SchoolAreaTabs } from '../shared/components/SchoolAreaTabs';
import { canAccessOperationsHub } from '../shared/lib/school-area-navigation';

const SchoolOperationsLayout = async ({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const { schoolDetails } = await getSchoolAccessOrNotFound(slug);

    if (!canAccessOperationsHub(schoolDetails)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied="section:operations"
            />
        );
    }

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Operacje"
                description="Sprawy wymagające reakcji w codziennej pracy szkoły"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do centrum szkoły"
            />

            <SchoolAreaTabs
                area="operations"
                schoolSlug={slug}
                policy={toSchoolPolicy(schoolDetails)}
            >
                {children}
            </SchoolAreaTabs>
        </div>
    );
};

export default SchoolOperationsLayout;
