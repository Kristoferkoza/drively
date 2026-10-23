import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import { SchoolAreaTabs } from '../shared/components/SchoolAreaTabs';
import { canAccessFinanceArea } from '../shared/lib/school-area-navigation-access';
import { getSchoolServiceOrders } from './zamowienia/lib/api';

// A count that failed shows no badge; the orders tab reports its own error.
const getAwaitingOrdersCount = (schoolSlug: string) =>
    getSchoolServiceOrders(schoolSlug, { limit: 1 }).then(
        (response) => response.awaitingFulfillmentCount,
        () => undefined,
    );

/** Keeping the header and tabs in the layout is what stops them disappearing while a tab loads. */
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
        denyAs: 'section:finances',
    });

    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const policy = toSchoolPolicy(access.schoolDetails);
    const awaitingOrders = canAccessFinanceArea(policy)
        ? await getAwaitingOrdersCount(slug)
        : undefined;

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

            <SchoolAreaTabs
                area="finances"
                schoolSlug={slug}
                policy={policy}
                badges={{ zamowienia: awaitingOrders }}
            >
                {children}
            </SchoolAreaTabs>
        </div>
    );
};

export default FinancesLayout;
