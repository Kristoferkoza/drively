import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { privatePageMetadata } from '@/lib/seo/metadata';
import {
    getPaymentProviderLabel,
    getSellerOnboardingLabel,
} from '@/lib/status/payments';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { FinancesAreaShell } from '../components/FinancesAreaShell';
import { SellerAccountCard } from '../components/settlements/SellerAccountCard';
import { SettlementPayoutsList } from '../components/settlements/SettlementPayoutsList';
import { SettlementSummaryCards } from '../components/settlements/SettlementSummaryCards';
import { SettlementTransactionsList } from '../components/settlements/SettlementTransactionsList';
import { getSchoolFinanceSettlement, getSchoolSellerAccount } from '../lib/api';

export const metadata = privatePageMetadata(
    'Wypłaty z Drively',
    'Analizuj rozliczenia, salda i finansowe podsumowania pracy szkoły jazdy.',
);
const FinanceSettlementsPage = async ({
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

    const [settlement, sellerAccount] = await Promise.all([
        getSchoolFinanceSettlement(slug),
        getSchoolSellerAccount(slug),
    ]);

    return (
        <FinancesAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <div className="space-y-6">
                <SettlementSummaryCards settlement={settlement.summary} />

                {sellerAccount ? (
                    <SellerAccountCard
                        account={sellerAccount}
                        canManage={access.canManageFinances}
                        schoolSlug={slug}
                    />
                ) : null}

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
                        {settlement.summary.sellerAccountUuid ? (
                            <p>
                                Konto rozliczeniowe:{' '}
                                <span className="text-foreground font-bold">
                                    {settlement.summary.sellerName}
                                </span>{' '}
                                ·{' '}
                                {getPaymentProviderLabel(
                                    settlement.summary.provider,
                                )}{' '}
                                · weryfikacja konta:{' '}
                                <span className="text-foreground font-bold">
                                    {getSellerOnboardingLabel(
                                        settlement.summary.onboardingStatus,
                                    )}
                                </span>
                            </p>
                        ) : null}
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
