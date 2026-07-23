import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { FinanceOverviewPanel } from './components/FinanceOverviewPanel';
import { FinancesAreaShell } from './components/FinancesAreaShell';
import { getSchoolFinances } from './lib/api';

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

    const [access, finances] = await Promise.all([
        getSchoolAccessOrNotFound(slug, {
            requireCapabilitiesAny: ['finances:view'],
        }),
        getSchoolFinances(slug),
    ]);

    return (
        <FinancesAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <FinanceOverviewPanel finances={finances} schoolSlug={slug} />
        </FinancesAreaShell>
    );
};

export default FinanceOverviewPage;
