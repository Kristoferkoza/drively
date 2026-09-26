import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden } from '@/server';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { AreaDenialState } from '../shared/components/AreaDenialState';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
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
