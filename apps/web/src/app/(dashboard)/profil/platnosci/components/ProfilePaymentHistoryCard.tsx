import { Receipt } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { BRAND_NAME } from '@/lib/brand';
import { isModuleEnabled } from '@/lib/feature-flags';
import { formatDate, formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import {
    getPaymentCheckoutStatusLabel,
    getPaymentCheckoutStatusVariant,
    getPaymentOrderStatusLabel,
    paymentBillingDocumentTypeLabels,
    showsCheckoutStatus,
} from '@/lib/payments/labels';
import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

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
                <EmptyState
                    icon={Receipt}
                    title="Nie masz jeszcze żadnych płatności."
                    description="Płatności zrobione w aplikacji pojawią się tutaj."
                    titleAs="p"
                    variant="inline"
                />
            ) : (
                sessions.map((session) => (
                    <article
                        key={session.uuid}
                        className="flex flex-col gap-3 rounded-md border p-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <Heading level={3} className="wrap-break-word">
                                    {session.productName}
                                </Heading>
                                {showsCheckoutStatus(session.status, {
                                    onlinePaymentsEnabled:
                                        isModuleEnabled('marketplace'),
                                }) && (
                                    <Badge
                                        variant={getPaymentCheckoutStatusVariant(
                                            session.status,
                                        )}
                                    >
                                        {getPaymentCheckoutStatusLabel(
                                            session.status,
                                        )}
                                    </Badge>
                                )}
                            </div>
                            <p className="text-muted-foreground text-sm">
                                {session.sourceLabel ||
                                    session.priceLabel ||
                                    `Płatność ${BRAND_NAME}`}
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
                                <p className="text-muted-foreground text-xs tabular-nums">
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
                                    {session.billingDocuments.map(
                                        (document) => (
                                            <p key={document.uuid}>
                                                {
                                                    paymentBillingDocumentTypeLabels[
                                                        document.documentType
                                                    ]
                                                }
                                                : {document.number} ·{' '}
                                                {formatDate(document.issueDate)}
                                            </p>
                                        ),
                                    )}
                                </div>
                            )}
                        </div>
                        <div className="space-y-1 lg:text-right">
                            <p className="text-lg font-bold tabular-nums">
                                {formatMoney(session.amount, {
                                    currency: session.currency,
                                })}
                            </p>
                            {/* The backend's checkoutUrl says where the payer's pending step continues. */}
                            {session.status === 'REQUIRES_ACTION' &&
                                isModuleEnabled('marketplace') && (
                                    <Button asChild size="sm">
                                        <a href={session.checkoutUrl}>
                                            Dokończ płatność
                                        </a>
                                    </Button>
                                )}
                        </div>
                    </article>
                ))
            )}
        </CardContent>
    </Card>
);
