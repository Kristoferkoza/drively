import { notFound } from 'next/navigation';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { canAccessFinanceTab } from '../../_shared/lib/schoolAreaNavigationAccess';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { FinancesAreaShell } from '../components/FinancesAreaShell';
import { InstructorSettlementsCard } from '../components/settlements/InstructorSettlementsCard';
import { SettlementPayoutsList } from '../components/settlements/SettlementPayoutsList';
import { SettlementSummaryCards } from '../components/settlements/SettlementSummaryCards';
import { SettlementTransactionsList } from '../components/settlements/SettlementTransactionsList';
import {
    getSchoolFinanceSettlement,
    getSchoolInstructorSettlements,
} from '../lib/api';

export const metadata = privatePageMetadata(
    'Rozliczenia szkoły',
    'Analizuj rozliczenia, salda i finansowe podsumowania pracy szkoły jazdy.',
);
const FinanceSettlementsPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;

    const [access, settlement, instructorSettlements] = await Promise.all([
        getSchoolAccessOrNotFound(slug, {
            requireCapabilitiesAny: ['finances:view'],
        }),
        getSchoolFinanceSettlement(slug),
        getSchoolInstructorSettlements(slug),
    ]);

    if (!canAccessFinanceTab(access.schoolDetails, 'settlements')) {
        notFound();
    }

    return (
        <FinancesAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <div className="space-y-6">
                <SettlementSummaryCards settlement={settlement.summary} />
                <InstructorSettlementsCard
                    settlements={instructorSettlements}
                />

                <Card>
                    <CardHeader>
                        <CardTitle>Model rozliczeń</CardTitle>
                        <CardDescription>
                            Płatności są rozdzielane między szkołę jazdy i
                            Drively zgodnie z modelem marketplace.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="text-muted-foreground space-y-3 text-sm">
                        <p>
                            Drively nie przyjmuje pieniędzy szkoły na własny
                            rachunek i nie udostępnia wniosków o wypłatę. Panel
                            pokazuje statusy, kwoty i wypłaty przypisane do
                            konta rozliczeniowego szkoły.
                        </p>
                        <p>
                            Konto rozliczeniowe:{' '}
                            <span className="text-foreground font-bold">
                                {settlement.summary.providerAccountId || 'demo'}
                            </span>{' '}
                            · onboarding:{' '}
                            <span className="text-foreground font-bold">
                                {settlement.summary.onboardingStatus ||
                                    'ACTIVE'}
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
                        transactionsTotalCount={
                            settlement.transactionsTotalCount
                        }
                    />
                </div>
            </div>
        </FinancesAreaShell>
    );
};

export default FinanceSettlementsPage;
