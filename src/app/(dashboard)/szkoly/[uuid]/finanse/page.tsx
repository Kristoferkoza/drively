import Link from 'next/link';

import { ClipboardList, Download, Wallet } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { getLicenseCategories } from '@/lib/category/api';
import { appendQueryString, schoolRoutes } from '@/lib/routes';

import { FinancesChart } from '../(finances)/components/FinancesChart';
import { getSchoolAccessOrNotFound } from '../lib/access';
import { FinanceCategoryTotals } from './components/FinanceCategoryTotals';
import { FinancePaymentsSection } from './components/FinancePaymentsSection';
import { FinanceSettlementCard } from './components/FinanceSettlementCard';
import { FinanceSummaryCards } from './components/FinanceSummaryCards';
import { getSchoolFinances } from './lib/api';
import { loadSchoolFinancesSearchParams } from './lib/searchParams';

const buildExportHref = (
    uuid: string,
    params: {
        szukaj: string;
        kategoria: string;
        status: string;
        od: string;
        do: string;
    },
) => {
    const searchParams = new URLSearchParams();

    if (params.szukaj) searchParams.set('szukaj', params.szukaj);
    if (params.kategoria) searchParams.set('kategoria', params.kategoria);
    if (params.status) searchParams.set('status', params.status);
    if (params.od) searchParams.set('od', params.od);
    if (params.do) searchParams.set('do', params.do);

    const query = searchParams.toString();
    return appendQueryString(
        schoolRoutes.financesExport.format({ schoolUuid: uuid }),
        query,
    );
};

export default async function FinancePage({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) {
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

    await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['financeView'],
    });

    const [finances, categories] = await Promise.all([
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

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Finanse"
                description="Monitoruj płatności kursów, przychody i zaległości."
                icon={Wallet}
                iconColor="purple"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do strony głównej"
            >
                <Button asChild variant="outline" size="sm">
                    <Link
                        href={schoolRoutes.serviceOrders.format({
                            schoolUuid: uuid,
                        })}
                    >
                        <ClipboardList
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Zamówienia usług
                    </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                    <Link href={buildExportHref(uuid, parsedSearchParams)}>
                        <Download
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Eksport CSV
                    </Link>
                </Button>
            </DashboardHeader>

            <FinanceSummaryCards summary={finances.summary} />
            <FinanceSettlementCard
                settlement={finances.settlement}
                schoolUuid={uuid}
            />

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(24rem,0.65fr)]">
                <div className="rounded-lg border bg-white p-4">
                    <h2 className="text-lg font-bold">Przychód miesięczny</h2>
                    <FinancesChart income={finances.monthlyRevenue} />
                </div>
                <FinanceCategoryTotals totals={finances.categoryTotals} />
            </div>

            <FinancePaymentsSection
                payments={finances.payments}
                paymentsTotalCount={finances.paymentsTotalCount}
                categories={categories}
            />
        </div>
    );
}
