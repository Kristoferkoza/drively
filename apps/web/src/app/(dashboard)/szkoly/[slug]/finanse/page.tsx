import { redirect } from 'next/navigation';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden } from '@/server';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { getWorkSchoolDetails } from '../lib/api/school';
import { AreaDenialState } from '../shared/components/AreaDenialState';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import { canAccessSchoolPricing } from '../shared/lib/school-area-navigation-access';
import { FinanceOverviewPanel } from './components/FinanceOverviewPanel';
import { ManagerialFinancePanel } from './components/ManagerialFinancePanel';
import { getSchoolFinances, getSchoolManagerialFinance } from './lib/api';

export const metadata = privatePageMetadata(
    'Finanse szkoły',
    'Monitoruj przychody, płatności i rozliczenia szkoły jazdy.',
);
const FinanceOverviewPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;

    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['finances:view'],
    });
    if (isSchoolAreaDenied(access)) {
        // A direct address lands where the navigation link does: whoever only
        // prices courses gets the price list instead of a refusal.
        const schoolDetails = await getWorkSchoolDetails(slug);
        if (schoolDetails && canAccessSchoolPricing(schoolDetails)) {
            redirect(schoolRoutes.pricing.format({ schoolSlug: slug }));
        }
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const [finances, managerial] = await Promise.all([
        getSchoolFinances(slug),
        // The report needs the reach of
        // the whole school, the rest of this page does not. A refusal stays in
        // its own panel instead of taking the payments list with it.
        getSchoolManagerialFinance(slug),
    ]);

    return (
        <>
            <FinanceOverviewPanel finances={finances} schoolSlug={slug} />
            {isForbidden(managerial) ? (
                // The report covers the whole school, including payouts
                // and complaints that carry no branch, so it needs the reach of
                // the whole school. The payments list above narrows and stays.
                <AreaDenialState denied="scope:finances:managerial-report" />
            ) : (
                managerial && <ManagerialFinancePanel managerial={managerial} />
            )}
        </>
    );
};

export default FinanceOverviewPage;
