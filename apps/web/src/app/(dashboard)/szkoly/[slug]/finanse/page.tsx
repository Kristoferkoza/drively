import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { FinanceOverviewPanel } from './components/FinanceOverviewPanel';
import { FinancesAreaShell } from './components/FinancesAreaShell';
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

    const [access, finances, managerial] = await Promise.all([
        getSchoolAccessOrNotFound(slug, {
            requireCapabilitiesAny: ['finances:view'],
        }),
        getSchoolFinances(slug),
        // L26-AN-10 slice 4/8. Same gate as the page, so no separate forbidden
        // branch: a reader who reaches this route may read these numbers too.
        getSchoolManagerialFinance(slug),
    ]);

    return (
        <FinancesAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <FinanceOverviewPanel finances={finances} schoolSlug={slug} />
            <ManagerialFinancePanel managerial={managerial} />
        </FinancesAreaShell>
    );
};

export default FinanceOverviewPage;
