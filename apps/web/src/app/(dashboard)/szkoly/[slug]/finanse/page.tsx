import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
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
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const [finances, managerial] = await Promise.all([
        getSchoolFinances(slug),
        // L26-AN-10 slice 4/8. Same gate as the page, so no separate forbidden
        // branch: a reader who reaches this route may read these numbers too.
        getSchoolManagerialFinance(slug),
    ]);

    return (
        <>
            <FinanceOverviewPanel finances={finances} schoolSlug={slug} />
            <ManagerialFinancePanel managerial={managerial} />
        </>
    );
};

export default FinanceOverviewPage;
