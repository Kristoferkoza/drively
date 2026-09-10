import { ForbiddenState } from '@/components/ForbiddenState';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { BRAND_NAME } from '@/lib/brand';
import { privatePageMetadata } from '@/lib/seo/metadata';
import {
    getPaymentProviderLabel,
    getSellerOnboardingLabel,
} from '@/lib/status/payments';
import { isForbidden } from '@/server';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { SellerAccountCard } from '../components/settlements/SellerAccountCard';
import { SettlementPayoutsList } from '../components/settlements/SettlementPayoutsList';
import { SettlementSummaryCards } from '../components/settlements/SettlementSummaryCards';
import { SettlementTransactionsList } from '../components/settlements/SettlementTransactionsList';
import { getSchoolFinanceSettlement, getSchoolSellerAccount } from '../lib/api';

export const metadata = privatePageMetadata(
    `Wypłaty z ${BRAND_NAME}`,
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
                titleAs="h2"
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const [settlement, sellerAccount] = await Promise.all([
        getSchoolFinanceSettlement(slug),
        getSchoolSellerAccount(slug),
    ]);

    // A refusal, not an empty page: the payouts here are the whole school's
    // and this reach does not cover them. Nothing else on this route answers
    // anything but data, so the null arm is the type's, not a state.
    if (!settlement || isForbidden(settlement)) {
        return (
            <ForbiddenState
                title="Wypłaty są poza Twoim zakresem danych"
                description="Konto rozliczeniowe u operatora płatności zna szkołę, a nie jej oddziały, więc te kwoty wymagają zakresu całej szkoły. Poproś właściciela o szerszy zakres, jeśli ich potrzebujesz."
                titleAs="h2"
            />
        );
    }

    return (
        <div className="space-y-6">
            <SettlementSummaryCards settlement={settlement.summary} />

            {sellerAccount && (
                <SellerAccountCard
                    account={sellerAccount}
                    canManage={access.canManageFinances}
                    schoolSlug={slug}
                />
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Model rozliczeń</CardTitle>
                    <CardDescription>
                        Płatności są rozdzielane między szkołę jazdy i{' '}
                        {BRAND_NAME}
                        zgodnie z modelem marketplace.
                    </CardDescription>
                </CardHeader>
                <CardContent className="text-muted-foreground space-y-3 text-sm">
                    <p>
                        {BRAND_NAME} nie przyjmuje pieniędzy szkoły na własny
                        rachunek i nie udostępnia wniosków o wypłatę. Panel
                        pokazuje statusy, kwoty i wypłaty przypisane do konta
                        rozliczeniowego szkoły.
                    </p>
                    {settlement.summary.sellerAccountUuid && (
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
                    )}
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
};

export default FinanceSettlementsPage;
