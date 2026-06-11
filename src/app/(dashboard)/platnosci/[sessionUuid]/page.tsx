import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import {
    AlertCircle,
    BadgePercent,
    CheckCircle2,
    CircleDollarSign,
    Clock3,
    MessageSquare,
    ReceiptText,
    RotateCcw,
    ShieldCheck,
    XCircle,
    type LucideIcon,
} from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatDate, formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import {
    getPaymentCheckoutSession,
    type PaymentCheckoutSession,
} from '@/lib/payments';
import { driverZoneRoutes, theoryRoutes } from '@/lib/routes';

import { PaymentComplaintCancelButton } from './PaymentComplaintCancelButton';
import { PaymentComplaintForm } from './PaymentComplaintForm';
import { PaymentStatusAutoRefresh } from './PaymentStatusAutoRefresh';

export const metadata: Metadata = {
    title: 'Płatność',
    description: 'Status płatności w Drively',
};

interface PaymentResultPageProps {
    params: Promise<{ sessionUuid: string }>;
}

type CheckoutStatusConfig = {
    label: string;
    title: string;
    description: string;
    badgeVariant: BadgeVariant;
    icon: LucideIcon;
};

const complaintTypeLabels: Record<
    PaymentCheckoutSession['complaints'][number]['complaintType'],
    string
> = {
    REFUND_REQUEST: 'Prośba o zwrot',
    ACCESS_PROBLEM: 'Problem z dostępem',
    INVOICE_REQUEST: 'Dokument sprzedaży',
    OTHER: 'Inna sprawa',
};

const complaintStatusLabels: Record<
    PaymentCheckoutSession['complaints'][number]['status'],
    string
> = {
    NEW: 'Nowa',
    IN_REVIEW: 'W weryfikacji',
    RESOLVED: 'Rozwiązana',
    REJECTED: 'Odrzucona',
    CANCELLED: 'Anulowana',
};

const billingDocumentTypeLabels: Record<
    PaymentCheckoutSession['billingDocuments'][number]['documentType'],
    string
> = {
    RECEIPT: 'Rachunek',
    INVOICE: 'Faktura',
};

const billingDocumentStatusLabels: Record<
    PaymentCheckoutSession['billingDocuments'][number]['status'],
    string
> = {
    ISSUED: 'Wystawiony',
    CANCELLED: 'Anulowany',
};

const orderStatusLabels: Record<
    NonNullable<PaymentCheckoutSession['orderStatus']>,
    string
> = {
    DRAFT: 'Szkic',
    PENDING_PAYMENT: 'Oczekuje na płatność',
    PAID: 'Opłacone',
    FAILED: 'Odrzucone',
    CANCELLED: 'Anulowane',
    EXPIRED: 'Wygasłe',
    REFUNDED: 'Zwrócone',
    PARTIALLY_REFUNDED: 'Częściowo zwrócone',
};

const buildPromotionRestrictionLabels = (session: PaymentCheckoutSession) => {
    const restrictions = session.promotionCodeSnapshot.restrictions;
    const labels: string[] = [];

    if (restrictions.minimumAmount > 0) {
        labels.push(
            `Minimalna kwota: ${formatMoney(restrictions.minimumAmount, {
                currency: session.currency,
            })}`,
        );
    }

    if (restrictions.appliesToPriceLabel) {
        labels.push(`Plan: ${restrictions.appliesToPriceLabel}`);
    } else if (restrictions.appliesToProductName) {
        labels.push(`Produkt: ${restrictions.appliesToProductName}`);
    } else if (restrictions.appliesToProductType) {
        labels.push(`Typ produktu: ${restrictions.appliesToProductType}`);
    }

    if (restrictions.sourceType) {
        labels.push(
            restrictions.sourceId
                ? `Źródło: ${restrictions.sourceType} / ${restrictions.sourceId}`
                : `Źródło: ${restrictions.sourceType}`,
        );
    }

    if (restrictions.endsAt) {
        labels.push(`Ważny do: ${formatDateTime(restrictions.endsAt)}`);
    }

    if (restrictions.maxRedemptionsPerUser > 0) {
        labels.push(
            `Limit na użytkownika: ${restrictions.maxRedemptionsPerUser}`,
        );
    }

    if (restrictions.maxRedemptions != null) {
        labels.push(`Limit globalny: ${restrictions.maxRedemptions}`);
    }

    return labels;
};

const statusConfig = {
    PENDING: {
        label: 'Oczekuje',
        title: 'Płatność oczekuje na potwierdzenie',
        description:
            'Nie odblokowaliśmy jeszcze dostępu. Ten ekran odświeża status automatycznie, a backend wygasi sesję po upływie jej ważności.',
        badgeVariant: 'pending',
        icon: Clock3,
    },
    REQUIRES_ACTION: {
        label: 'Wymaga działania',
        title: 'Operator wymaga dodatkowego potwierdzenia',
        description:
            'Dostęp pozostaje zablokowany do momentu potwierdzenia płatności po stronie operatora. Jeżeli potwierdzenie nie nadejdzie przed końcem ważności, backend oznaczy checkout jako wygasły.',
        badgeVariant: 'pending',
        icon: AlertCircle,
    },
    SUCCEEDED: {
        label: 'Opłacona',
        title: 'Płatność zakończona sukcesem',
        description:
            'Dostęp został nadany przez backend na podstawie statusu checkoutu i uprawnień.',
        badgeVariant: 'success',
        icon: CheckCircle2,
    },
    FAILED: {
        label: 'Odrzucona',
        title: 'Płatność została odrzucona',
        description:
            'Dostęp nie został nadany. Możesz wrócić do produktu i spróbować ponownie.',
        badgeVariant: 'destructive',
        icon: XCircle,
    },
    CANCELLED: {
        label: 'Anulowana',
        title: 'Checkout został anulowany',
        description:
            'Nie pobraliśmy płatności i nie nadaliśmy dostępu do produktu.',
        badgeVariant: 'destructive',
        icon: XCircle,
    },
    EXPIRED: {
        label: 'Wygasła',
        title: 'Sesja checkoutu wygasła',
        description:
            'Ten checkout nie może już odblokować dostępu. Wróć do produktu i utwórz nową płatność.',
        badgeVariant: 'destructive',
        icon: XCircle,
    },
} as const satisfies Record<
    PaymentCheckoutSession['status'],
    CheckoutStatusConfig
>;

export default async function PaymentResultPage({
    params,
}: PaymentResultPageProps) {
    const { sessionUuid } = await params;
    const session = await getPaymentCheckoutSession(sessionUuid).catch(
        () => null,
    );

    if (!session) notFound();

    const currentStatus = statusConfig[session.status];
    const Icon = currentStatus.icon;
    const commissionPolicyLabel =
        session.commissionPolicySnapshot.policyName ||
        session.commissionPolicyCode ||
        'Brak';
    const providerFeePolicyLabel =
        session.providerFeePolicySnapshot.policyName ||
        session.providerFeePolicyCode ||
        'Brak';
    const shouldAutoRefresh =
        session.status === 'PENDING' || session.status === 'REQUIRES_ACTION';
    const promotionRestrictionLabels = buildPromotionRestrictionLabels(session);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={CircleDollarSign}
                title="Płatność"
                description={
                    'Status jest pobierany z backendu, a nie wyłącznie z parametrów powrotu z checkoutu.'
                }
            />

            <Card>
                <CardHeader className="gap-3">
                    <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                            <CardTitle className="flex items-center gap-2">
                                <Icon
                                    className="text-primary size-5 shrink-0"
                                    aria-hidden="true"
                                />
                                {currentStatus.title}
                            </CardTitle>
                            <CardDescription>
                                {session.productName} ·{' '}
                                {session.sourceLabel || session.priceLabel}
                            </CardDescription>
                        </div>

                        <Badge variant={currentStatus.badgeVariant}>
                            {currentStatus.label}
                        </Badge>
                    </div>
                </CardHeader>

                <CardContent className="space-y-5">
                    <p className="text-muted-foreground text-sm">
                        {currentStatus.description}
                    </p>

                    <PaymentStatusAutoRefresh enabled={shouldAutoRefresh} />

                    <div className="grid gap-3 sm:grid-cols-5">
                        <div className="rounded-lg border p-4">
                            <p className="text-muted-foreground text-sm">
                                Kwota
                            </p>
                            <p className="text-xl font-bold">
                                {formatMoney(session.amount, {
                                    currency: session.currency,
                                })}
                            </p>
                        </div>
                        <div className="rounded-lg border p-4">
                            <p className="text-muted-foreground text-sm">
                                Prowizja platformy
                            </p>
                            <p className="text-xl font-bold">
                                {formatMoney(session.platformFeeAmount, {
                                    currency: session.currency,
                                })}
                            </p>
                        </div>
                        <div className="rounded-lg border p-4">
                            <p className="text-muted-foreground text-sm">
                                Opłata operatora
                            </p>
                            <p className="text-xl font-bold">
                                {formatMoney(session.providerFeeAmount, {
                                    currency: session.currency,
                                })}
                            </p>
                        </div>
                        <div className="rounded-lg border p-4">
                            <p className="text-muted-foreground text-sm">
                                Dla sprzedawcy
                            </p>
                            <p className="text-xl font-bold">
                                {formatMoney(session.sellerAmount, {
                                    currency: session.currency,
                                })}
                            </p>
                        </div>
                        <div className="rounded-lg border p-4">
                            <p className="text-muted-foreground text-sm">
                                Zwrócono
                            </p>
                            <p className="text-xl font-bold">
                                {formatMoney(session.refundedAmount, {
                                    currency: session.currency,
                                })}
                            </p>
                        </div>
                    </div>

                    <div className="grid gap-3 rounded-lg border p-4 text-sm sm:grid-cols-5">
                        <div>
                            <p className="text-muted-foreground">
                                Transakcja operatora
                            </p>
                            <p className="font-bold">
                                {session.latestTransactionStatus || 'Brak'}
                            </p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">
                                Ważność checkoutu
                            </p>
                            <p className="font-bold">
                                {session.expiresAt
                                    ? formatDateTime(session.expiresAt)
                                    : 'Bez terminu'}
                            </p>
                            {shouldAutoRefresh && session.expiresAt && (
                                <p className="text-muted-foreground text-xs">
                                    Po tym terminie backend może wygasić sesję.
                                </p>
                            )}
                        </div>
                        <div>
                            <p className="text-muted-foreground">Dostęp</p>
                            <p className="font-bold">
                                {session.accessGranted
                                    ? 'Nadany'
                                    : 'Nie nadano'}
                            </p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">
                                Polityka prowizji
                            </p>
                            <p className="font-bold">{commissionPolicyLabel}</p>
                            <p className="text-muted-foreground">
                                {session.commissionPolicySnapshot.rate}%
                            </p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">
                                Polityka operatora
                            </p>
                            <p className="font-bold">
                                {providerFeePolicyLabel}
                            </p>
                            <p className="text-muted-foreground">
                                {session.providerFeePolicySnapshot.rate}%
                            </p>
                        </div>
                    </div>

                    {session.promotionCode && (
                        <Card className="bg-muted/30">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <BadgePercent
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Promocja
                                </CardTitle>
                                <CardDescription>
                                    Kod {session.promotionCode} obniżył kwotę
                                    checkoutu albo dodał bonusowy dostęp.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
                                <div>
                                    <p className="text-muted-foreground">
                                        Kwota przed rabatem
                                    </p>
                                    <p className="font-bold">
                                        {formatMoney(session.originalAmount, {
                                            currency: session.currency,
                                        })}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">
                                        Rabat
                                    </p>
                                    <p className="font-bold">
                                        {formatMoney(
                                            session.promotionDiscountAmount,
                                            { currency: session.currency },
                                        )}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">
                                        Snapshot
                                    </p>
                                    <p className="font-bold">
                                        {session.promotionCodeSnapshot.name ||
                                            session.promotionCode}
                                    </p>
                                    <p className="text-muted-foreground">
                                        {
                                            session.promotionCodeSnapshot
                                                .discountType
                                        }
                                        {session.promotionCodeSnapshot
                                            .bonusEntitlementCode
                                            ? [
                                                  ' · bonus',
                                                  session.promotionCodeSnapshot
                                                      .bonusEntitlementCode,
                                              ].join(' ')
                                            : ''}
                                    </p>
                                </div>
                                {promotionRestrictionLabels.length > 0 && (
                                    <div className="space-y-1 sm:col-span-3">
                                        <p className="font-bold">
                                            Warunki kodu
                                        </p>
                                        <ul className="text-muted-foreground list-disc space-y-1 pl-4">
                                            {promotionRestrictionLabels.map(
                                                (label) => (
                                                    <li key={label}>{label}</li>
                                                ),
                                            )}
                                        </ul>
                                    </div>
                                )}
                                {session.promotionRedemptions.map(
                                    (redemption) => (
                                        <p
                                            key={redemption.uuid}
                                            className="text-muted-foreground sm:col-span-3"
                                        >
                                            Realizacja: {redemption.status}
                                            {redemption.bonusEntitlementUuid
                                                ? ' · bonusowy dostęp nadany'
                                                : ''}
                                        </p>
                                    ),
                                )}
                            </CardContent>
                        </Card>
                    )}

                    {session.orderUuid && (
                        <Card className="bg-muted/30">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <ReceiptText
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Zamówienie
                                </CardTitle>
                                <CardDescription>
                                    Status zamówienia:{' '}
                                    <span className="font-bold">
                                        {session.orderStatus
                                            ? orderStatusLabels[
                                                  session.orderStatus
                                              ]
                                            : 'Brak'}
                                    </span>
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {session.orderLines.map((line) => (
                                    <div
                                        key={line.uuid}
                                        className="bg-background flex flex-col gap-2 rounded-lg border p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        <div>
                                            <p className="font-bold">
                                                {line.label}
                                            </p>
                                            <p className="text-muted-foreground">
                                                {line.quantity} ×{' '}
                                                {formatMoney(line.unitAmount, {
                                                    currency: line.currency,
                                                })}
                                            </p>
                                        </div>
                                        <p className="font-bold">
                                            {formatMoney(line.totalAmount, {
                                                currency: line.currency,
                                            })}
                                        </p>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}

                    {session.billingDocuments.length > 0 && (
                        <Card className="bg-muted/30">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <ReceiptText
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Dokumenty sprzedaży
                                </CardTitle>
                                <CardDescription>
                                    Rachunki i faktury wystawione dla tego
                                    checkoutu. W trybie demo zapisujemy numer i
                                    dane dokumentu bez generowania PDF.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {session.billingDocuments.map((document) => (
                                    <div
                                        key={document.uuid}
                                        className="bg-background grid gap-2 rounded-lg border p-3 text-sm sm:grid-cols-4"
                                    >
                                        <div>
                                            <p className="text-muted-foreground">
                                                Typ
                                            </p>
                                            <p className="font-bold">
                                                {
                                                    billingDocumentTypeLabels[
                                                        document.documentType
                                                    ]
                                                }
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground">
                                                Numer
                                            </p>
                                            <p className="font-bold">
                                                {document.number}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground">
                                                Data wystawienia
                                            </p>
                                            <p className="font-bold">
                                                {formatDate(document.issueDate)}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground">
                                                Kwota
                                            </p>
                                            <p className="font-bold">
                                                {formatMoney(document.amount, {
                                                    currency: document.currency,
                                                })}
                                            </p>
                                        </div>
                                        <p className="text-muted-foreground sm:col-span-4">
                                            Status:{' '}
                                            {
                                                billingDocumentStatusLabels[
                                                    document.status
                                                ]
                                            }
                                            {' · '}Nabywca: {document.buyerName}
                                            {document.buyerTaxId
                                                ? ` · NIP: ${document.buyerTaxId}`
                                                : ''}
                                        </p>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}


                    {session.refunds.length > 0 && (
                        <Card className="bg-muted/30">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <RotateCcw
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Zwroty
                                </CardTitle>
                                <CardDescription>
                                    Korekty płatności zapisane przez backend i
                                    przyszłe zdarzenia operatora.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {session.refunds.map((refund) => (
                                    <div
                                        key={refund.uuid}
                                        className="bg-background grid gap-2 rounded-lg border p-3 text-sm sm:grid-cols-5"
                                    >
                                        <div>
                                            <p className="text-muted-foreground">
                                                Status
                                            </p>
                                            <p className="font-bold">
                                                {refund.status === 'SUCCEEDED'
                                                    ? 'Zrealizowany'
                                                    : refund.status}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground">
                                                Kwota
                                            </p>
                                            <p className="font-bold">
                                                {formatMoney(refund.amount, {
                                                    currency: refund.currency,
                                                })}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground">
                                                Opłata operatora
                                            </p>
                                            <p className="font-bold">
                                                {formatMoney(
                                                    refund.providerFeeAmount,
                                                    {
                                                        currency:
                                                            refund.currency,
                                                    },
                                                )}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground">
                                                Dla sprzedawcy
                                            </p>
                                            <p className="font-bold">
                                                {formatMoney(
                                                    refund.sellerAmount,
                                                    {
                                                        currency:
                                                            refund.currency,
                                                    },
                                                )}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground">
                                                Data
                                            </p>
                                            <p className="font-bold">
                                                {refund.processedAt
                                                    ? formatDateTime(
                                                          refund.processedAt,
                                                      )
                                                    : 'Oczekuje'}
                                            </p>
                                        </div>
                                        {refund.reason && (
                                            <p className="text-muted-foreground sm:col-span-5">
                                                {refund.reason}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}

                    <Card className="bg-muted/30">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <MessageSquare
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                Reklamacje i zgłoszenia
                            </CardTitle>
                            <CardDescription>
                                Samoobsługowe zgłoszenia trafiają do backendu
                                jako osobny audyt sprawy płatniczej. Decyzje o
                                zwrocie i dokumentach sprzedaży nadal obsługuje
                                support.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {session.complaints.length > 0 && (
                                <div className="space-y-3">
                                    {session.complaints.map((complaint) => (
                                        <div
                                            key={complaint.uuid}
                                            className="bg-background rounded-lg border p-3 text-sm"
                                        >
                                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                                <div>
                                                    <p className="font-bold">
                                                        {complaint.subject}
                                                    </p>
                                                    <p className="text-muted-foreground">
                                                        {
                                                            complaintTypeLabels[
                                                                complaint
                                                                    .complaintType
                                                            ]
                                                        }{' '}
                                                        ·{' '}
                                                        {
                                                            complaintStatusLabels[
                                                                complaint.status
                                                            ]
                                                        }
                                                    </p>
                                                </div>
                                                <p className="text-muted-foreground text-xs">
                                                    {formatDateTime(
                                                        complaint.createdAt,
                                                    )}
                                                </p>
                                            </div>
                                            <p className="text-muted-foreground mt-2">
                                                {complaint.message}
                                            </p>
                                            {complaint.requestedAmount !=
                                                null && (
                                                <p className="text-muted-foreground mt-2 text-xs">
                                                    Kwota w zgłoszeniu:{' '}
                                                    <span className="text-foreground font-bold">
                                                        {formatMoney(
                                                            complaint.requestedAmount,
                                                            {
                                                                currency:
                                                                    complaint.currency,
                                                            },
                                                        )}
                                                    </span>
                                                </p>
                                            )}
                                            {complaint.refund && (
                                                <p className="text-muted-foreground mt-2 text-xs">
                                                    Powiązany zwrot:{' '}
                                                    <span className="text-foreground font-bold">
                                                        {formatMoney(
                                                            complaint.refund
                                                                .amount,
                                                            {
                                                                currency:
                                                                    complaint
                                                                        .refund
                                                                        .currency,
                                                            },
                                                        )}
                                                    </span>
                                                    {' · '}
                                                    {complaint.refund.status}
                                                </p>
                                            )}
                                            {complaint.handledAt && (
                                                <p className="text-muted-foreground mt-2 text-xs">
                                                    Ostatnia aktualizacja
                                                    supportu:{' '}
                                                    {formatDateTime(
                                                        complaint.handledAt,
                                                    )}
                                                    {complaint.handledByEmail
                                                        ? ` · ${complaint.handledByEmail}`
                                                        : ''}
                                                </p>
                                            )}
                                            {complaint.resolutionNote && (
                                                <p className="text-muted-foreground mt-2 text-xs">
                                                    Odpowiedź supportu:{' '}
                                                    {complaint.resolutionNote}
                                                </p>
                                            )}
                                            {complaint.canBeCancelledByUser && (
                                                <PaymentComplaintCancelButton
                                                    sessionUuid={session.uuid}
                                                    complaintUuid={
                                                        complaint.uuid
                                                    }
                                                />
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                            <PaymentComplaintForm
                                sessionUuid={session.uuid}
                                currency={session.currency}
                                maxRequestedAmount={session.originalAmount}
                            />
                        </CardContent>
                    </Card>

                    {session.acceptedConsents.length > 0 && (
                        <Card className="bg-muted/30">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <ShieldCheck
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Zgody checkoutu
                                </CardTitle>
                                <CardDescription>
                                    Audyt zgód zaakceptowanych przy tworzeniu
                                    płatności za dostęp cyfrowy lub subskrypcję.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {session.acceptedConsents.map((consent) => (
                                    <div
                                        key={`${consent.consentType}-${consent.version}`}
                                        className="bg-background rounded-lg border p-3 text-sm"
                                    >
                                        <p className="font-bold">
                                            {consent.label}
                                        </p>
                                        <p className="text-muted-foreground">
                                            {consent.statement}
                                        </p>
                                        <p className="text-muted-foreground text-xs">
                                            Wersja {consent.version}
                                            {consent.acceptedAt
                                                ? ` · zaakceptowano ${formatDateTime(
                                                      consent.acceptedAt,
                                                  )}`
                                                : ''}
                                        </p>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}

                    {session.failureReason && (
                        <p className="text-destructive text-sm font-bold">
                            {session.failureReason}
                        </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                        <Button asChild>
                            <Link href={theoryRoutes.dashboard.format()}>
                                Przejdź do teorii
                            </Link>
                        </Button>
                        <Button asChild variant="outline">
                            <Link href={driverZoneRoutes.hub.format()}>
                                Wróć do Strefy kierowcy
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
