import type { SearchParams } from 'nuqs/server';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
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
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug } = await params;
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

    const [finances, categories] = await Promise.all([
        getSchoolFinances(slug, {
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

    return (
        <FinancesAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <FinancePaymentsPanel
                payments={finances.payments}
                paymentsTotalCount={finances.paymentsTotalCount}
                categories={categories}
                exportHref={buildFinanceExportHref(slug, parsedSearchParams)}
            />
        </FinancesAreaShell>
    );
};

export default FinancePaymentsPage;
