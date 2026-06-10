import Link from 'next/link';

import { Banknote, CheckCircle2, Clock3, Landmark } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import { schoolRoutes } from '@/lib/routes';

import type { FinanceSettlement } from '../lib/schemas';

interface FinanceSettlementCardProps {
    settlement: FinanceSettlement;
    schoolUuid: string;
}

const SELLER_STATUS_LABELS: Record<string, string> = {
    ACTIVE: 'Aktywne',
    NEEDS_VERIFICATION: 'Wymaga weryfikacji',
    DISABLED: 'Wyłączone',
};

const ONBOARDING_STATUS_LABELS: Record<string, string> = {
    NOT_STARTED: 'Nie rozpoczęto',
    PENDING: 'W toku',
    ACTIVE: 'Aktywny',
    RESTRICTED: 'Ograniczony',
};

const PROVIDER_PAYOUT_STATUS_LABELS: Record<string, string> = {
    DRAFT: 'Szkic operatora',
    PENDING: 'Oczekuje u operatora',
    PAID: 'Rozliczona przez operatora',
    FAILED: 'Odrzucona',
    CANCELLED: 'Anulowana',
};

export const FinanceSettlementCard = ({
    settlement,
    schoolUuid,
}: FinanceSettlementCardProps) => {
    const lastPayout = settlement.lastProviderPayout;

    return (
        <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle>Rozliczenia operatora</CardTitle>
                <Button asChild variant="outline" size="sm">
                    <Link
                        href={schoolRoutes.settlements.format({ schoolUuid })}
                    >
                        <Landmark className="size-4" aria-hidden="true" />
                        Szczegóły rozliczeń
                    </Link>
                </Button>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid gap-3 md:grid-cols-4">
                    <div className="rounded-lg border p-4">
                        <div className="text-muted-foreground flex items-center gap-2 text-sm">
                            <Clock3 className="size-4" aria-hidden="true" />U
                            operatora
                        </div>
                        <p className="mt-2 text-2xl font-bold tabular-nums">
                            {formatMoney(settlement.providerPendingAmount, {
                                currency: settlement.currency,
                            })}
                        </p>
                    </div>
                    <div className="rounded-lg border p-4">
                        <div className="text-muted-foreground flex items-center gap-2 text-sm">
                            <Landmark className="size-4" aria-hidden="true" />
                            Zaplanowane
                        </div>
                        <p className="mt-2 text-2xl font-bold tabular-nums">
                            {formatMoney(settlement.providerScheduledAmount, {
                                currency: settlement.currency,
                            })}
                        </p>
                    </div>
                    <div className="rounded-lg border p-4">
                        <div className="text-muted-foreground flex items-center gap-2 text-sm">
                            <CheckCircle2
                                className="size-4"
                                aria-hidden="true"
                            />
                            Rozliczone
                        </div>
                        <p className="mt-2 text-2xl font-bold tabular-nums">
                            {formatMoney(settlement.providerPaidAmount, {
                                currency: settlement.currency,
                            })}
                        </p>
                    </div>
                    <div className="rounded-lg border p-4">
                        <div className="text-muted-foreground flex items-center gap-2 text-sm">
                            <Banknote className="size-4" aria-hidden="true" />
                            Sprzedaż brutto
                        </div>
                        <p className="mt-2 text-2xl font-bold tabular-nums">
                            {formatMoney(settlement.grossAmount, {
                                currency: settlement.currency,
                            })}
                        </p>
                    </div>
                </div>

                <div className="rounded-lg border p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p className="font-bold">{settlement.sellerName}</p>
                            <p className="text-muted-foreground text-sm">
                                Konto sprzedawcy u operatora płatności. Drively
                                nie przechowuje środków szkoły na własnym
                                rachunku.
                            </p>
                        </div>
                        <Badge showIcon={false}>
                            {SELLER_STATUS_LABELS[settlement.sellerStatus] ??
                                settlement.sellerStatus}
                        </Badge>
                    </div>
                    <div className="mt-4 grid gap-3 text-sm md:grid-cols-6">
                        <div>
                            <p className="text-muted-foreground">
                                Prowizja Drively
                            </p>
                            <p className="font-bold tabular-nums">
                                {formatMoney(settlement.platformFeeAmount, {
                                    currency: settlement.currency,
                                })}
                            </p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">
                                Opłata operatora
                            </p>
                            <p className="font-bold tabular-nums">
                                {formatMoney(settlement.providerFeeAmount, {
                                    currency: settlement.currency,
                                })}
                            </p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">
                                Należne szkole
                            </p>
                            <p className="font-bold tabular-nums">
                                {formatMoney(settlement.sellerAmount, {
                                    currency: settlement.currency,
                                })}
                            </p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">
                                Po koszcie operatora
                            </p>
                            <p className="font-bold tabular-nums">
                                {formatMoney(settlement.providerNetAmount, {
                                    currency: settlement.currency,
                                })}
                            </p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">Onboarding</p>
                            <p className="font-bold">
                                {ONBOARDING_STATUS_LABELS[
                                    settlement.onboardingStatus
                                ] ?? settlement.onboardingStatus}
                            </p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">
                                Ostatnie rozliczenie
                            </p>
                            {lastPayout ? (
                                <p className="font-bold">
                                    {PROVIDER_PAYOUT_STATUS_LABELS[
                                        lastPayout.status
                                    ] ?? lastPayout.status}{' '}
                                    · {formatDate(lastPayout.paidAt)}
                                </p>
                            ) : (
                                <p className="font-bold">Brak rozliczeń</p>
                            )}
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
