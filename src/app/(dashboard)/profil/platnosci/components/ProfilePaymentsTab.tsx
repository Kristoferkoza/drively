import {
    BadgePercent,
    CreditCard,
    KeyRound,
    ReceiptText,
    RefreshCcw,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatDate, formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import type {
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentPromotionRedemption,
    PaymentSubscription,
} from '@/lib/payments/schemas';

import { CancelSubscriptionButton } from './CancelSubscriptionButton';
import { PromotionCodeRedeemCard } from './PromotionCodeRedeemCard';

interface ProfilePaymentsData {
    sessions: PaymentCheckoutSession[];
    entitlements: PaymentEntitlement[];
    subscriptions: PaymentSubscription[];
    promotionRedemptions: PaymentPromotionRedemption[];
}

interface ProfilePaymentsTabProps {
    payments: ProfilePaymentsData;
}

const getPaymentStatusLabel = (status: PaymentCheckoutSession['status']) => {
    switch (status) {
        case 'SUCCEEDED':
            return 'Opłacona';
        case 'FAILED':
            return 'Odrzucona';
        case 'PENDING':
            return 'Oczekuje';
        case 'REQUIRES_ACTION':
            return 'Wymaga działania';
        case 'CANCELLED':
            return 'Anulowana';
        case 'EXPIRED':
            return 'Wygasła';
        default:
            return status;
    }
};

const getPaymentStatusVariant = (status: PaymentCheckoutSession['status']) => {
    switch (status) {
        case 'SUCCEEDED':
            return 'success';
        case 'FAILED':
            return 'destructive';
        case 'PENDING':
        case 'REQUIRES_ACTION':
            return 'pending';
        case 'CANCELLED':
        case 'EXPIRED':
            return 'secondary';
        default:
            return 'default';
    }
};

const getOrderStatusLabel = (status: PaymentCheckoutSession['orderStatus']) => {
    switch (status) {
        case 'PAID':
            return 'Opłacone';
        case 'PENDING_PAYMENT':
            return 'Oczekuje na płatność';
        case 'FAILED':
            return 'Odrzucone';
        case 'CANCELLED':
            return 'Anulowane';
        case 'EXPIRED':
            return 'Wygasłe';
        case 'REFUNDED':
            return 'Zwrócone';
        case 'PARTIALLY_REFUNDED':
            return 'Częściowo zwrócone';
        case 'DRAFT':
            return 'Szkic';
        case null:
            return 'Brak zamówienia';
    }
};

const getBillingDocumentTypeLabel = (
    documentType: PaymentCheckoutSession['billingDocuments'][number]['documentType'],
) => {
    switch (documentType) {
        case 'RECEIPT':
            return 'Rachunek';
        case 'INVOICE':
            return 'Faktura';
        default:
            return documentType;
    }
};

const getEntitlementStatusLabel = (status: PaymentEntitlement['status']) => {
    switch (status) {
        case 'ACTIVE':
            return 'Aktywny';
        case 'EXPIRED':
            return 'Wygasły';
        case 'REVOKED':
            return 'Cofnięty';
        default:
            return status;
    }
};

const getEntitlementGrantSourceLabel = (
    grantSource: PaymentEntitlement['grantSource'],
) => {
    switch (grantSource) {
        case 'CHECKOUT':
            return 'Zakup';
        case 'MANUAL':
            return 'Ręczny grant';
        case 'PROMOTION':
            return 'Promocja';
        case 'SUPPORT':
            return 'Obsługa klienta';
        default:
            return grantSource;
    }
};

const getPromotionRedemptionStatusLabel = (
    status: PaymentPromotionRedemption['status'],
) => {
    switch (status) {
        case 'APPLIED':
            return 'Zastosowany';
        case 'REDEEMED':
            return 'Zrealizowany';
        case 'CANCELLED':
            return 'Anulowany';
        default:
            return status;
    }
};

const getPromotionRedemptionStatusVariant = (
    status: PaymentPromotionRedemption['status'],
) => {
    switch (status) {
        case 'REDEEMED':
            return 'success';
        case 'APPLIED':
            return 'pending';
        case 'CANCELLED':
            return 'secondary';
        default:
            return 'default';
    }
};

const getSubscriptionStatusLabel = (status: PaymentSubscription['status']) => {
    switch (status) {
        case 'ACTIVE':
            return 'Aktywna';
        case 'CANCELLED':
            return 'Anulowana';
        case 'EXPIRED':
            return 'Wygasła';
        case 'PAST_DUE':
            return 'Wymaga płatności';
        default:
            return status;
    }
};

const EmptyState = ({ children }: { children: React.ReactNode }) => (
    <div className="text-muted-foreground rounded-lg border border-dashed p-6 text-sm">
        {children}
    </div>
);

const SummaryTile = ({
    label,
    value,
    icon: Icon,
}: {
    label: string;
    value: string | number;
    icon: React.ComponentType<{ className?: string }>;
}) => (
    <Card>
        <CardContent className="flex items-center gap-4 p-4">
            <span className="bg-primary/10 text-primary rounded-lg p-3">
                <Icon className="size-5" aria-hidden="true" />
            </span>
            <div>
                <p className="text-muted-foreground text-sm">{label}</p>
                <p className="text-xl font-bold">{value}</p>
            </div>
        </CardContent>
    </Card>
);

const PaymentHistoryCard = ({
    sessions,
}: {
    sessions: PaymentCheckoutSession[];
}) => (
    <Card>
        <CardHeader>
            <CardTitle>Historia płatności</CardTitle>
            <CardDescription>
                Wszystkie mockowe płatności utworzone przez centralny checkout.
            </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
            {sessions.length === 0 ? (
                <EmptyState>Nie masz jeszcze żadnych płatności.</EmptyState>
            ) : (
                sessions.map((session) => (
                    <article
                        key={session.uuid}
                        className="flex flex-col gap-3 rounded-lg border p-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                        <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-bold">
                                    {session.productName}
                                </h3>
                                <Badge
                                    variant={getPaymentStatusVariant(
                                        session.status,
                                    )}
                                >
                                    {getPaymentStatusLabel(session.status)}
                                </Badge>
                            </div>
                            <p className="text-muted-foreground text-sm">
                                {session.sourceLabel ||
                                    session.priceLabel ||
                                    'Checkout Drively'}
                            </p>
                            <p className="text-muted-foreground text-xs">
                                Utworzono: {formatDateTime(session.createdAt)}
                            </p>
                            <p className="text-muted-foreground text-xs">
                                Zamówienie:{' '}
                                {getOrderStatusLabel(session.orderStatus)}
                            </p>
                            {session.promotionCode && (
                                <p className="text-muted-foreground text-xs">
                                    Kod: {session.promotionCode} · rabat{' '}
                                    {formatMoney(
                                        session.promotionDiscountAmount,
                                        {
                                            currency: session.currency,
                                        },
                                    )}
                                </p>
                            )}

                            {session.billingDocuments.length > 0 && (
                                <div className="text-muted-foreground space-y-1 text-xs">
                                    {session.billingDocuments.map((document) => (
                                        <p key={document.uuid}>
                                            {getBillingDocumentTypeLabel(
                                                document.documentType,
                                            )}
                                            : {document.number} ·{' '}
                                            {formatDate(document.issueDate)}
                                        </p>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="space-y-1 lg:text-right">
                            <p className="text-lg font-bold">
                                {formatMoney(session.amount, {
                                    currency: session.currency,
                                })}
                            </p>
                            <p className="text-muted-foreground text-xs">
                                Prowizja Drively:{' '}
                                {formatMoney(session.platformFeeAmount, {
                                    currency: session.currency,
                                })}
                            </p>
                            <p className="text-muted-foreground text-xs">
                                Opłata operatora:{' '}
                                {formatMoney(session.providerFeeAmount, {
                                    currency: session.currency,
                                })}
                            </p>
                        </div>
                    </article>
                ))
            )}
        </CardContent>
    </Card>
);

const EntitlementsCard = ({
    entitlements,
}: {
    entitlements: PaymentEntitlement[];
}) => (
    <Card>
        <CardHeader>
            <CardTitle>Aktywne dostępy</CardTitle>
            <CardDescription>
                Uprawnienia nadane przez płatności, subskrypcje, promocje albo
                obsługę.
            </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
            {entitlements.length === 0 ? (
                <EmptyState>Nie masz jeszcze płatnych dostępów.</EmptyState>
            ) : (
                entitlements.map((entitlement) => (
                    <article
                        key={entitlement.uuid}
                        className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="space-y-1">
                            <h3 className="font-bold">{entitlement.label}</h3>
                            <p className="text-muted-foreground text-sm">
                                Kod dostępu: {entitlement.code}
                            </p>
                            <p className="text-muted-foreground text-xs">
                                Źródło:{' '}
                                {getEntitlementGrantSourceLabel(
                                    entitlement.grantSource,
                                )}
                                {entitlement.grantReference
                                    ? ` · ${entitlement.grantReference}`
                                    : ''}
                            </p>
                            {entitlement.grantReason && (
                                <p className="text-muted-foreground text-xs">
                                    Powód: {entitlement.grantReason}
                                </p>
                            )}
                        </div>
                        <div className="space-y-2 sm:text-right">
                            <Badge
                                variant={
                                    entitlement.status === 'ACTIVE'
                                        ? 'success'
                                        : 'secondary'
                                }
                            >
                                {getEntitlementStatusLabel(entitlement.status)}
                            </Badge>
                            <p className="text-muted-foreground text-xs">
                                {entitlement.expiresAt
                                    ? `Ważny do ${formatDate(entitlement.expiresAt)}`
                                    : 'Dostęp bezterminowy'}
                            </p>
                        </div>
                    </article>
                ))
            )}
        </CardContent>
    </Card>
);

const PromotionRedemptionsCard = ({
    redemptions,
}: {
    redemptions: PaymentPromotionRedemption[];
}) => (
    <Card>
        <CardHeader>
            <CardTitle>Wykorzystane kody promocyjne</CardTitle>
            <CardDescription>
                Historia kodów użytych przy checkoutach oraz samodzielnych
                bonusów nadanych bez płatności.
            </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
            {redemptions.length === 0 ? (
                <EmptyState>Nie wykorzystano jeszcze żadnego kodu.</EmptyState>
            ) : (
                redemptions.map((redemption) => (
                    <article
                        key={redemption.uuid}
                        className="flex flex-col gap-3 rounded-lg border p-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                        <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-bold">
                                    {redemption.promotionCode}
                                </h3>
                                <Badge
                                    variant={getPromotionRedemptionStatusVariant(
                                        redemption.status,
                                    )}
                                >
                                    {getPromotionRedemptionStatusLabel(
                                        redemption.status,
                                    )}
                                </Badge>
                            </div>
                            <p className="text-muted-foreground text-sm">
                                {redemption.promotionName}
                            </p>
                            <p className="text-muted-foreground text-xs">
                                Dodano: {formatDateTime(redemption.createdAt)}
                            </p>
                            {redemption.redeemedAt && (
                                <p className="text-muted-foreground text-xs">
                                    Zrealizowano:{' '}
                                    {formatDateTime(redemption.redeemedAt)}
                                </p>
                            )}
                            {redemption.checkoutSessionUuid && (
                                <p className="text-muted-foreground text-xs">
                                    Powiązany checkout:{' '}
                                    {redemption.checkoutSessionUuid}
                                </p>
                            )}
                            {redemption.bonusEntitlementUuid && (
                                <p className="text-muted-foreground text-xs">
                                    Bonusowy dostęp został nadany.
                                </p>
                            )}
                        </div>
                        <div className="space-y-1 lg:text-right">
                            <p className="text-lg font-bold">
                                -
                                {formatMoney(redemption.discountAmount, {
                                    currency: redemption.currency,
                                })}
                            </p>
                            <p className="text-muted-foreground text-xs">
                                Do zapłaty po rabacie:{' '}
                                {formatMoney(redemption.finalAmount, {
                                    currency: redemption.currency,
                                })}
                            </p>
                        </div>
                    </article>
                ))
            )}
        </CardContent>
    </Card>
);

const SubscriptionsCard = ({
    subscriptions,
}: {
    subscriptions: PaymentSubscription[];
}) => (
    <Card>
        <CardHeader>
            <CardTitle>Subskrypcje</CardTitle>
            <CardDescription>
                Mockowe subskrypcje teorii i Drively Premium z anulowaniem
                odnowienia.
            </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
            {subscriptions.length === 0 ? (
                <EmptyState>Nie masz aktywnych subskrypcji.</EmptyState>
            ) : (
                subscriptions.map((subscription) => (
                    <article
                        key={subscription.uuid}
                        className="flex flex-col gap-4 rounded-lg border p-4 xl:flex-row xl:items-center xl:justify-between"
                    >
                        <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-bold">
                                    {subscription.productName}
                                </h3>
                                <Badge
                                    variant={
                                        subscription.status === 'ACTIVE'
                                            ? 'success'
                                            : 'secondary'
                                    }
                                >
                                    {getSubscriptionStatusLabel(
                                        subscription.status,
                                    )}
                                </Badge>
                            </div>
                            <p className="text-muted-foreground text-sm">
                                {subscription.priceLabel} ·{' '}
                                {formatMoney(subscription.amount, {
                                    currency: subscription.currency,
                                })}
                            </p>
                            <p className="text-muted-foreground text-xs">
                                Okres:{' '}
                                {formatDate(subscription.currentPeriodStart)} -{' '}
                                {formatDate(subscription.currentPeriodEnd)}
                            </p>
                            {subscription.cancelAtPeriodEnd && (
                                <div className="space-y-1 rounded-lg border p-3 text-sm">
                                    <p className="font-bold text-amber-700">
                                        Odnowienie zostanie anulowane po
                                        zakończeniu okresu.
                                    </p>
                                    <p className="text-muted-foreground">
                                        Dostęp pozostaje aktywny do{' '}
                                        {subscription.cancellationEffectiveAt
                                            ? formatDate(
                                                  subscription.cancellationEffectiveAt,
                                              )
                                            : formatDate(
                                                  subscription.currentPeriodEnd,
                                              )}
                                        . Anulowanie nie tworzy automatycznego
                                        zwrotu.
                                    </p>
                                </div>
                            )}
                            {subscription.status === 'EXPIRED' && (
                                <div className="space-y-1 rounded-lg border p-3 text-sm">
                                    <p className="font-bold">
                                        Opłacony okres subskrypcji dobiegł
                                        końca.
                                    </p>
                                    <p className="text-muted-foreground">
                                        Dostęp zakończył się{' '}
                                        {formatDate(
                                            subscription.currentPeriodEnd,
                                        )}
                                        . Ponowne wykupienie planu utworzy nowy
                                        okres rozliczeniowy.
                                    </p>
                                </div>
                            )}
                        </div>
                        <CancelSubscriptionButton
                            subscriptionUuid={subscription.uuid}
                            disabled={
                                subscription.status !== 'ACTIVE' ||
                                subscription.cancelAtPeriodEnd
                            }
                        />
                    </article>
                ))
            )}
        </CardContent>
    </Card>
);

export const ProfilePaymentsTab = ({ payments }: ProfilePaymentsTabProps) => {
    const successfulPayments = payments.sessions.filter(
        (session) => session.status === 'SUCCEEDED',
    );
    const activeEntitlements = payments.entitlements.filter(
        (entitlement) => entitlement.status === 'ACTIVE',
    );
    const activeSubscriptions = payments.subscriptions.filter(
        (subscription) => subscription.status === 'ACTIVE',
    );
    const redeemedPromotions = payments.promotionRedemptions.filter(
        (redemption) => redemption.status === 'REDEEMED',
    );

    return (
        <section className="space-y-6" aria-labelledby="profile-payments-title">
            <header className="space-y-1">
                <h2 id="profile-payments-title" className="text-lg font-bold">
                    Płatności i dostępy
                </h2>
                <p className="text-muted-foreground text-sm">
                    Sprawdzaj historię płatności, aktywne dostępy i statusy
                    subskrypcji w jednym miejscu.
                </p>
            </header>

            <div className="grid gap-4 md:grid-cols-4">
                <SummaryTile
                    icon={ReceiptText}
                    label="Opłacone płatności"
                    value={successfulPayments.length}
                />
                <SummaryTile
                    icon={KeyRound}
                    label="Aktywne dostępy"
                    value={activeEntitlements.length}
                />
                <SummaryTile
                    icon={RefreshCcw}
                    label="Aktywne subskrypcje"
                    value={activeSubscriptions.length}
                />
                <SummaryTile
                    icon={BadgePercent}
                    label="Zrealizowane kody"
                    value={redeemedPromotions.length}
                />
            </div>

            <PromotionCodeRedeemCard />
            <PromotionRedemptionsCard
                redemptions={payments.promotionRedemptions}
            />
            <SubscriptionsCard subscriptions={payments.subscriptions} />
            <EntitlementsCard entitlements={payments.entitlements} />
            <PaymentHistoryCard sessions={payments.sessions} />

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <CreditCard
                            className="text-primary size-5"
                            aria-hidden="true"
                        />
                        Co obejmuje ten widok?
                    </CardTitle>
                    <CardDescription>
                        To pierwszy panel użytkownika dla centralnego systemu
                        płatności.
                    </CardDescription>
                </CardHeader>
                <CardContent className="text-muted-foreground space-y-2 text-sm">
                    <p>
                        Dane pochodzą z centralnego modułu płatności, więc
                        obejmują teorię, premium, płatne materiały i zapisy na
                        kursy.
                    </p>
                    <p>
                        Anulowanie subskrypcji działa teraz mockowo: dostęp
                        zostaje aktywny do końca opłaconego okresu, a realne
                        odnowienia będą później obsługiwane przez adapter
                        operatora płatności.
                    </p>
                </CardContent>
            </Card>
        </section>
    );
};
