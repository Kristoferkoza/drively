import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { CheckCircle2, CircleDollarSign, XCircle } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatMoney } from '@/lib/formatters/money';
import { getPaymentCheckoutSession } from '@/lib/payments';
import { driverZoneRoutes, theoryRoutes } from '@/lib/routes';

export const metadata: Metadata = {
    title: 'Płatność',
    description: 'Status płatności w Drively',
};

interface PaymentResultPageProps {
    params: Promise<{ sessionUuid: string }>;
}

const statusLabels = {
    PENDING: 'Oczekuje',
    SUCCEEDED: 'Opłacona',
    FAILED: 'Odrzucona',
    CANCELLED: 'Anulowana',
} as const;

export default async function PaymentResultPage({
    params,
}: PaymentResultPageProps) {
    const { sessionUuid } = await params;
    const session = await getPaymentCheckoutSession(sessionUuid).catch(
        () => null,
    );

    if (!session) notFound();

    const isSucceeded = session.status === 'SUCCEEDED';
    const Icon = isSucceeded ? CheckCircle2 : XCircle;

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={CircleDollarSign}
                title="Płatność"
                description="Mock płatności działa centralnie dla kursów, teorii i materiałów."
            />

            <Card>
                <CardHeader className="gap-3">
                    <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                            <CardTitle className="flex items-center gap-2">
                                <Icon className="text-primary size-5 shrink-0" />
                                {session.productName}
                            </CardTitle>
                            <CardDescription>
                                {session.sourceLabel || session.priceLabel}
                            </CardDescription>
                        </div>

                        <Badge
                            variant={isSucceeded ? 'success' : 'destructive'}
                        >
                            {statusLabels[session.status]}
                        </Badge>
                    </div>
                </CardHeader>

                <CardContent className="space-y-5">
                    <div className="grid gap-3 sm:grid-cols-3">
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
                                Dla sprzedawcy
                            </p>
                            <p className="text-xl font-bold">
                                {formatMoney(session.sellerAmount, {
                                    currency: session.currency,
                                })}
                            </p>
                        </div>
                    </div>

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
