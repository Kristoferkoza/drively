import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import { SchoolFinancesTabs } from '../shared/components/SchoolAreaTabs';

/**
 * The area is open to whoever can read money or prices; which of the two a tab
 * needs is still answered by that tab. Keeping the header and the tabs in the
 * layout is what stops them from disappearing while a tab loads.
 */
const FinancesLayout = async ({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['finances:view', 'pricing:view'],
    });

    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Finanse"
                description="Wpłaty, wypłaty, cennik i usługi szkoły"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do centrum szkoły"
            />

            <SchoolFinancesTabs
                schoolSlug={slug}
                policy={toSchoolPolicy(access.schoolDetails)}
            >
                {children}
            </SchoolFinancesTabs>
        </div>
    );
};

export default FinancesLayout;
