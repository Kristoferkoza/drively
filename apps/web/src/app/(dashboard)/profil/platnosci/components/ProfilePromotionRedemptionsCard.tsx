import { Ticket } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import {
    getPaymentPromotionRedemptionStatusLabel,
    getPaymentPromotionRedemptionStatusVariant,
} from '@/lib/payments/labels';
import type { PaymentPromotionRedemption } from '@/lib/payments/schemas';

interface ProfilePromotionRedemptionsCardProps {
    redemptions: PaymentPromotionRedemption[];
}

export const ProfilePromotionRedemptionsCard = ({
    redemptions,
}: ProfilePromotionRedemptionsCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Wykorzystane kody promocyjne</CardTitle>
            <CardDescription>
                Historia kodów użytych przy płatnościach oraz bonusów nadanych
                bez zakupu.
            </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
            {redemptions.length === 0 ? (
                <EmptyState
                    icon={Ticket}
                    title="Nie wykorzystano jeszcze żadnego kodu."
                    description="Kody wpisane przy płatności pojawią się tutaj."
                    titleAs="p"
                    variant="inline"
                />
            ) : (
                redemptions.map((redemption) => (
                    <article
                        key={redemption.uuid}
                        className="flex flex-col gap-3 rounded-md border p-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <Heading level={3} className="wrap-break-word">
                                    {redemption.promotionCode}
                                </Heading>
                                <Badge
                                    variant={getPaymentPromotionRedemptionStatusVariant(
                                        redemption.status,
                                    )}
                                >
                                    {getPaymentPromotionRedemptionStatusLabel(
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
                                    Wykorzystano:{' '}
                                    {formatDateTime(redemption.redeemedAt)}
                                </p>
                            )}
                            {redemption.bonusEntitlementUuid && (
                                <p className="text-muted-foreground text-xs">
                                    Bonusowy dostęp został nadany.
                                </p>
                            )}
                        </div>
                        <div className="space-y-1 lg:text-right">
                            <p className="text-lg font-bold tabular-nums">
                                -
                                {formatMoney(redemption.discountAmount, {
                                    currency: redemption.currency,
                                })}
                            </p>
                            <p className="text-muted-foreground text-xs tabular-nums">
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
