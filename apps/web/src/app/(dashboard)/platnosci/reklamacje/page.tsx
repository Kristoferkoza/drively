import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { BRAND_NAME } from '@/lib/brand';
import { getPaymentAdminComplaints } from '@/lib/payments/api';
import { paymentRoutes } from '@/lib/routes';

import { PaymentComplaintAdminList } from './components/PaymentComplaintAdminList';
import { PaymentComplaintAdminSummary } from './components/PaymentComplaintAdminSummary';
import { PaymentComplaintStatusFilters } from './components/PaymentComplaintStatusFilters';
import {
    getPaymentComplaintAdminStats,
    resolveComplaintStatusFilter,
} from './components/complaint-admin-helpers';

export const metadata: Metadata = {
    title: 'Reklamacje płatności',
    description: `Kolejka obsługi reklamacji i zgłoszeń płatniczych w ${BRAND_NAME}`,
};

interface PaymentComplaintAdminPageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const PaymentComplaintAdminPage = async ({
    searchParams,
}: PaymentComplaintAdminPageProps) => {
    const params = await searchParams;
    const status = resolveComplaintStatusFilter(params.status);
    const complaints = await getPaymentAdminComplaints({ status });
    if (complaints === null) {
        redirect(paymentRoutes.account.format());
    }

    const stats = getPaymentComplaintAdminStats(complaints);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Reklamacje płatności"
                description={[
                    'Kolejka zgłoszeń płatniczych dla zespołu obsługi.',
                    'Możesz zweryfikować sprawę, zapisać decyzję i utworzyć zwrot, gdy zgłoszenie tego wymaga.',
                ].join(' ')}
                backLinkHref={paymentRoutes.account.format()}
                backLinkText="Wróć do płatności profilu"
            >
                <Button asChild variant="outline">
                    <Link href={paymentRoutes.operationsAdmin.format()}>
                        Monitoring płatności
                    </Link>
                </Button>
            </DashboardHeader>

            <PaymentComplaintAdminSummary stats={stats} />
            <PaymentComplaintStatusFilters status={status} />
            <PaymentComplaintAdminList
                complaints={complaints}
                hasActiveFilters={status !== undefined}
            />
        </div>
    );
};

export default PaymentComplaintAdminPage;
