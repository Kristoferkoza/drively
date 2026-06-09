import { Landmark } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { getSchoolFinanceSettlement } from '../finanse/lib/api';
import { PayoutRequestButton } from './components/PayoutRequestButton';
import { SettlementPayoutsList } from './components/SettlementPayoutsList';
import { SettlementSummaryCards } from './components/SettlementSummaryCards';
import { SettlementTransactionsList } from './components/SettlementTransactionsList';

export default async function SchoolSettlementsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['financeView'],
    });

    const settlement = await getSchoolFinanceSettlement(uuid);
    const hasAvailablePayout = settlement.summary.pendingPayoutAmount > 0;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Rozliczenia"
                description="Kontroluj saldo sprzedawcy, wypłaty i transakcje z centralnego systemu płatności."
                icon={Landmark}
                iconColor="purple"
                backLinkHref={schoolRoutes.finances.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do finansów"
            />

            <SettlementSummaryCards settlement={settlement.summary} />

            <Card>
                <CardHeader>
                    <CardTitle>Wniosek o wypłatę</CardTitle>
                    <CardDescription>
                        Mockowy wniosek rezerwuje dostępne środki jako wypłatę oczekującą.
                        Realny operator płatności zostanie później podłączony w tym miejscu.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="text-sm text-muted-foreground">
                        {hasAvailablePayout
                            ? 'Dostępne środki mogą zostać objęte nowym wnioskiem o wypłatę.'
                            : 'Brak środków dostępnych do nowego wniosku.'}
                    </div>
                    <PayoutRequestButton
                        schoolUuid={uuid}
                        disabled={!hasAvailablePayout}
                    />
                </CardContent>
            </Card>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                <SettlementPayoutsList
                    payouts={settlement.payouts}
                    payoutsTotalCount={settlement.payoutsTotalCount}
                />
                <SettlementTransactionsList
                    transactions={settlement.transactions}
                    transactionsTotalCount={settlement.transactionsTotalCount}
                />
            </div>
        </div>
    );
}
