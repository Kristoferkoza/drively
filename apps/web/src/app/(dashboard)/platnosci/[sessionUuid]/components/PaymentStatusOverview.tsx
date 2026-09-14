import { CardContent } from '@/components/ui/card';

import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

import { PaymentStatusAutoRefresh } from '../PaymentStatusAutoRefresh';
import { PaymentAmountSummary } from './payment-status-overview/PaymentAmountSummary';
import { PaymentStatusHero } from './payment-status-overview/PaymentStatusHero';
import { PaymentTransactionSummary } from './payment-status-overview/PaymentTransactionSummary';
import {
    checkoutStatusContent,
    pendingCheckoutStatuses,
} from './payment-status-overview/payment-status-content';

interface PaymentStatusOverviewProps {
    session: PaymentCheckoutSession;
}

export const PaymentStatusOverview = ({
    session,
}: PaymentStatusOverviewProps) => {
    const statusContent = checkoutStatusContent[session.status];
    const shouldAutoRefresh = pendingCheckoutStatuses.includes(session.status);

    return (
        <>
            <PaymentStatusHero session={session} />

            <CardContent className="space-y-5">
                <p className="text-muted-foreground text-sm">
                    {statusContent.description}
                </p>

                <PaymentStatusAutoRefresh enabled={shouldAutoRefresh} />

                <PaymentAmountSummary session={session} />

                <PaymentTransactionSummary
                    session={session}
                    shouldAutoRefresh={shouldAutoRefresh}
                />
            </CardContent>
        </>
    );
};
