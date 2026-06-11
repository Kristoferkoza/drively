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
import {
    getPaymentOrderStatusLabel,
    paymentBillingDocumentTypeLabels,
    paymentCheckoutStatusLabels,
    paymentCheckoutStatusVariants,
} from '@/lib/payments/labels';
import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

import { ProfilePaymentsEmptyState } from './ProfilePaymentsEmptyState';

interface ProfilePaymentHistoryCardProps {
    sessions: PaymentCheckoutSession[];
}

export const ProfilePaymentHistoryCard = ({
    sessions,
}: ProfilePaymentHistoryCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Historia płatności</CardTitle>
            <CardDescription>
                Płatności utworzone dla teorii, Premium, materiałów i kursów.
            </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
            {sessions.length === 0 ? (
                <ProfilePaymentsEmptyState>
                    Nie masz jeszcze żadnych płatności.
                </ProfilePaymentsEmptyState>
            ) : (
                sessions.map((session) => (
                    <article
                        key={session.uuid}
                        className="flex flex-col gap-3 rounded-lg border p-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="wrap-break-word font-bold">
                                    {session.productName}
                                </h3>
                                <Badge
                                    variant={
                                        paymentCheckoutStatusVariants[
                                            session.status
                                        ]
                                    }
                                >
                                    {paymentCheckoutStatusLabels[session.status]}
                                </Badge>
                            </div>
                            <p className="text-muted-foreground text-sm">
                                {session.sourceLabel ||
                                    session.priceLabel ||
                                    'Płatność Drively'}
                            </p>
                            <p className="text-muted-foreground text-xs">
                                Utworzono: {formatDateTime(session.createdAt)}
                            </p>
                            <p className="text-muted-foreground text-xs">
                                Zamówienie:{' '}
                                {getPaymentOrderStatusLabel(
                                    session.orderStatus,
                                )}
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
                                            {
                                                paymentBillingDocumentTypeLabels[
                                                    document.documentType
                                                ]
                                            }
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
