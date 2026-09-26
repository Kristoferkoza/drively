import { RefreshCw } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { BRAND_NAME } from '@/lib/brand';
import { formatDate } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import { paymentSubscriptionStatusLabels } from '@/lib/payments/labels';
import type { PaymentSubscription } from '@/lib/payments/schemas';

import { CancelSubscriptionButton } from './CancelSubscriptionButton';

interface ProfileSubscriptionsCardProps {
    subscriptions: PaymentSubscription[];
}

export const ProfileSubscriptionsCard = ({
    subscriptions,
}: ProfileSubscriptionsCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Subskrypcje</CardTitle>
            <CardDescription>
                Subskrypcje teorii i {BRAND_NAME} Premium z możliwością
                anulowania odnowienia.
            </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
            {subscriptions.length === 0 ? (
                <EmptyState
                    icon={RefreshCw}
                    title="Nie masz aktywnych subskrypcji."
                    description="Subskrypcja pojawi się tutaj po wykupieniu planu teorii."
                    titleAs="p"
                    variant="inline"
                />
            ) : (
                subscriptions.map((subscription) => (
                    <article
                        key={subscription.uuid}
                        className="flex flex-col gap-4 rounded-md border p-4 xl:flex-row xl:items-center xl:justify-between"
                    >
                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-bold wrap-break-word">
                                    {subscription.productName}
                                </h3>
                                <Badge
                                    variant={
                                        subscription.status === 'ACTIVE'
                                            ? 'success'
                                            : 'secondary'
                                    }
                                >
                                    {
                                        paymentSubscriptionStatusLabels[
                                            subscription.status
                                        ]
                                    }
                                </Badge>
                            </div>
                            <p className="text-muted-foreground text-sm tabular-nums">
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
                            {/* A rule, not a third box. The card draws one
                                border, the subscription row draws another, and
                                a full border here made every level look equally
                                important (DESIGN.md, one container per level). */}
                            {subscription.cancelAtPeriodEnd && (
                                <div className="border-border space-y-1 border-l-2 pl-3 text-sm">
                                    <p className="text-warning-text font-bold">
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
                                <div className="border-border space-y-1 border-l-2 pl-3 text-sm">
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
                            accessEndsOn={formatDate(
                                subscription.currentPeriodEnd,
                            )}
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
