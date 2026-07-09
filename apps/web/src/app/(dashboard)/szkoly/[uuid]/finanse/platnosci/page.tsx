import { notFound } from 'next/navigation';

import type { SearchParams } from 'nuqs/server';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { canAccessFinanceTab } from '../../_shared/lib/schoolAreaNavigationAccess';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { FinancePaymentsPanel } from '../components/FinancePaymentsPanel';
import { FinancesAreaShell } from '../components/FinancesAreaShell';
import { getSchoolFinances } from '../lib/api';
import { buildFinanceExportHref } from '../lib/export-href';
import { loadSchoolFinancesSearchParams } from '../lib/searchParams';

export const metadata = privatePageMetadata(
    'Płatności szkoły',
    'Przeglądaj płatności kursantów i kontroluj status transakcji szkoły.',
);
const FinancePaymentsPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { uuid } = await params;
    const parsedSearchParams =
        await loadSchoolFinancesSearchParams(searchParams);
    const {
        szukaj,
        kategoria,
        status,
        od,
        do: dateTo,
        limit,
        offset,
    } = parsedSearchParams;

    const [access, finances, categories] = await Promise.all([
        getSchoolAccessOrNotFound(uuid, {
            requireGroupsAny: ['financeView'],
        }),
        getSchoolFinances(uuid, {
            search: szukaj,
            category: kategoria,
            status,
            dateFrom: od,
            dateTo,
            limit,
            offset,
        }),
        getLicenseCategories(),
    ]);

    if (!canAccessFinanceTab(access.schoolDetails.permissions, 'payments')) {
        notFound();
    }

    return (
        <FinancesAreaShell
            schoolUuid={uuid}
            permissions={access.schoolDetails.permissions}
        >
            <FinancePaymentsPanel
                payments={finances.payments}
                paymentsTotalCount={finances.paymentsTotalCount}
                categories={categories}
                exportHref={buildFinanceExportHref(uuid, parsedSearchParams)}
            />
        </FinancesAreaShell>
    );
};

export default FinancePaymentsPage;
