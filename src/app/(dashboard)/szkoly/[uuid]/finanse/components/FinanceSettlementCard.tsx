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

const PAYOUT_STATUS_LABELS: Record<string, string> = {
    DRAFT: 'Szkic',
    PENDING: 'Oczekuje',
    PAID: 'Wypłacona',
    FAILED: 'Odrzucona',
    CANCELLED: 'Anulowana',
};

export const FinanceSettlementCard = ({
    settlement,
    schoolUuid,
}: FinanceSettlementCardProps) => {
    const lastPayout = settlement.lastPayout;

    return (
        <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle>Rozliczenia i wypłaty</CardTitle>
                <Button asChild variant="outline" size="sm">
                    <Link href={schoolRoutes.settlements.format({ schoolUuid })}>
                        <Landmark className="size-4" aria-hidden="true" />
                        Szczegóły rozliczeń
                    </Link>
                </Button>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid gap-3 md:grid-cols-4">
                    <div className="rounded-lg border p-4">
                        <div className="text-muted-foreground flex items-center gap-2 text-sm">
                            <Clock3 className="size-4" aria-hidden="true" />
                            Oczekuje na wypłatę
                        </div>
                        <p className="mt-2 text-2xl font-bold tabular-nums">
                            {formatMoney(settlement.pendingPayoutAmount, {
                                currency: settlement.currency,
                            })}
                        </p>
                    </div>
                    <div className="rounded-lg border p-4">
                        <div className="text-muted-foreground flex items-center gap-2 text-sm">
                            <Landmark className="size-4" aria-hidden="true" />
                            Wnioski w toku
                        </div>
                        <p className="mt-2 text-2xl font-bold tabular-nums">
                            {formatMoney(settlement.scheduledPayoutAmount, {
                                currency: settlement.currency,
                            })}
                        </p>
                    </div>
                    <div className="rounded-lg border p-4">
                        <div className="text-muted-foreground flex items-center gap-2 text-sm">
                            <CheckCircle2 className="size-4" aria-hidden="true" />
                            Wypłacono
                        </div>
                        <p className="mt-2 text-2xl font-bold tabular-nums">
                            {formatMoney(settlement.paidPayoutAmount, {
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
                                Konto rozliczeniowe szkoły w centralnym systemie płatności.
                            </p>
                        </div>
                        <Badge showIcon={false}>
                            {SELLER_STATUS_LABELS[settlement.sellerStatus] ??
                                settlement.sellerStatus}
                        </Badge>
                    </div>
                    <div className="mt-4 grid gap-3 text-sm md:grid-cols-3">
                        <div>
                            <p className="text-muted-foreground">Prowizja Drively</p>
                            <p className="font-bold tabular-nums">
                                {formatMoney(settlement.platformFeeAmount, {
                                    currency: settlement.currency,
                                })}
                            </p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">Należne szkole</p>
                            <p className="font-bold tabular-nums">
                                {formatMoney(settlement.sellerAmount, {
                                    currency: settlement.currency,
                                })}
                            </p>
                        </div>
                        <div>
                            <p className="text-muted-foreground">Ostatnia wypłata</p>
                            {lastPayout ? (
                                <p className="font-bold">
                                    {PAYOUT_STATUS_LABELS[lastPayout.status] ??
                                        lastPayout.status}{' '}
                                    · {formatDate(lastPayout.paidAt)}
                                </p>
                            ) : (
                                <p className="font-bold">Brak wypłat</p>
                            )}
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
