import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { Activity } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getPaymentOperationsSummary } from '@/lib/payments/api';
import { paymentRoutes } from '@/lib/routes';

import { PaymentOperationsMetricGrid } from './components/payment-operations/PaymentOperationsMetricGrid';
import { PaymentOperationsSectionsGrid } from './components/payment-operations/PaymentOperationsSectionsGrid';
import { PaymentOperationsThresholdsCard } from './components/payment-operations/PaymentOperationsThresholdsCard';

export const metadata: Metadata = {
    title: 'Operacje płatności',
    description: 'Monitoring operacyjny centralnego systemu płatności Drivingo',
};

const PaymentOperationsPage = async () => {
    const summary = await getPaymentOperationsSummary();
    if (summary === null) {
        redirect(paymentRoutes.account.format());
    }

    const attentionCount = summary.sections.filter(
        (section) => section.severity !== 'success' && section.count > 0,
    ).length;

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Activity}
                title="Operacje płatności"
                description="Staffowy monitoring checkoutów, zdarzeń płatności, reklamacji, zwrotów i subskrypcji wymagających uwagi."
                backLinkHref={paymentRoutes.account.format()}
                backLinkText="Wróć do płatności profilu"
            />

            <PaymentOperationsMetricGrid
                attentionCount={attentionCount}
                summary={summary}
            />

            <PaymentOperationsThresholdsCard
                staleCheckoutMinutes={summary.staleCheckoutMinutes}
                recentFailureDays={summary.recentFailureDays}
            />

            <PaymentOperationsSectionsGrid sections={summary.sections} />
        </div>
    );
};

export default PaymentOperationsPage;
