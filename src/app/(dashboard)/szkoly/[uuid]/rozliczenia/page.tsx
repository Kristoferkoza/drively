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

import { getSchoolFinanceSettlement } from '../finanse/lib/api';
import { getSchoolAccessOrNotFound } from '../lib/access';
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

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Rozliczenia"
                description="Kontroluj sprzedaż, prowizję Drively i wypłaty dla konta szkoły. Środki szkoły nie są przechowywane na rachunku Drively."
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
                    <CardTitle>Model rozliczeń</CardTitle>
                    <CardDescription>
                        Płatności są rozdzielane między szkołę jazdy i Drively
                        zgodnie z modelem marketplace.
                    </CardDescription>
                </CardHeader>
                <CardContent className="text-muted-foreground space-y-3 text-sm">
                    <p>
                        Drively nie przyjmuje pieniędzy szkoły na własny
                        rachunek i nie udostępnia wniosków o wypłatę. Panel
                        pokazuje statusy, kwoty i wypłaty przypisane do konta
                        rozliczeniowego szkoły.
                    </p>
                    <p>
                        Konto rozliczeniowe:{' '}
                        <span className="text-foreground font-bold">
                            {settlement.summary.providerAccountId || 'demo'}
                        </span>{' '}
                        · onboarding:{' '}
                        <span className="text-foreground font-bold">
                            {settlement.summary.onboardingStatus || 'ACTIVE'}
                        </span>
                    </p>
                </CardContent>
            </Card>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                <SettlementPayoutsList
                    payouts={settlement.providerPayouts}
                    payoutsTotalCount={settlement.providerPayoutsTotalCount}
                />
                <SettlementTransactionsList
                    transactions={settlement.transactions}
                    transactionsTotalCount={settlement.transactionsTotalCount}
                />
            </div>
        </div>
    );
}
