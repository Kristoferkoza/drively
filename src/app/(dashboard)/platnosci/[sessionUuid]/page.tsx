import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { CircleDollarSign } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { getPaymentCheckoutSession } from '@/lib/payments';
import { driverZoneRoutes, theoryRoutes } from '@/lib/routes';

import { PaymentBillingDocumentsDetails } from './components/PaymentBillingDocumentsDetails';
import { PaymentComplaintsDetails } from './components/PaymentComplaintsDetails';
import { PaymentConsentsDetails } from './components/PaymentConsentsDetails';
import { PaymentOrderDetails } from './components/PaymentOrderDetails';
import { PaymentPromotionDetails } from './components/PaymentPromotionDetails';
import { PaymentRefundsDetails } from './components/PaymentRefundsDetails';
import { PaymentStatusOverview } from './components/PaymentStatusOverview';

export const metadata: Metadata = {
    title: 'Płatność',
    description: 'Status płatności w Drivingo',
};

interface PaymentResultPageProps {
    params: Promise<{ sessionUuid: string }>;
}

const PaymentResultPage = async ({
    params,
}: PaymentResultPageProps) => {
    const { sessionUuid } = await params;
    const session = await getPaymentCheckoutSession(sessionUuid).catch(
        () => null,
    );

    if (!session) notFound();

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={CircleDollarSign}
                title="Płatność"
                description="Sprawdź status płatności, aktywację dostępu, dokumenty sprzedaży i zgłoszenia."
            />

            <Card>
                <PaymentStatusOverview session={session} />

                <CardContent className="space-y-5 pt-0">
                    <PaymentPromotionDetails session={session} />
                    <PaymentOrderDetails session={session} />
                    <PaymentBillingDocumentsDetails session={session} />
                    <PaymentRefundsDetails session={session} />
                    <PaymentComplaintsDetails session={session} />
                    <PaymentConsentsDetails session={session} />

                    {session.failureReason && (
                        <p className="text-destructive text-sm font-bold">
                            {session.failureReason}
                        </p>
                    )}

                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                        <Button asChild className="w-full sm:w-auto">
                            <Link href={theoryRoutes.dashboard.format()}>
                                Przejdź do teorii
                            </Link>
                        </Button>
                        <Button
                            asChild
                            variant="outline"
                            className="w-full sm:w-auto"
                        >
                            <Link href={driverZoneRoutes.hub.format()}>
                                Wróć do Strefy kierowcy
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default PaymentResultPage;
