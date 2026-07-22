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
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;

    const [access, finances] = await Promise.all([
        getSchoolAccessOrNotFound(uuid, {
            requireCapabilitiesAny: ['finances:view'],
        }),
        getSchoolFinances(uuid),
    ]);

    return (
        <FinancesAreaShell
            schoolUuid={uuid}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <FinanceOverviewPanel finances={finances} schoolUuid={uuid} />
        </FinancesAreaShell>
    );
};

export default FinanceOverviewPage;
