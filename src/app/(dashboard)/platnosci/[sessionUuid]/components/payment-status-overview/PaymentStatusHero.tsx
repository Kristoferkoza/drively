import { Badge } from '@/components/ui/badge';
import {
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import {
    paymentCheckoutStatusLabels,
    paymentCheckoutStatusVariants,
} from '@/lib/payments/labels';
import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

import { checkoutStatusContent } from './paymentStatusContent';

interface PaymentStatusHeroProps {
    session: PaymentCheckoutSession;
}

export const PaymentStatusHero = ({ session }: PaymentStatusHeroProps) => {
    const statusContent = checkoutStatusContent[session.status];
    const Icon = statusContent.icon;

    return (
        <CardHeader className="gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                    <CardTitle className="flex items-center gap-2">
                        <Icon
                            className="text-primary size-5 shrink-0"
                            aria-hidden="true"
                        />
                        {statusContent.title}
                    </CardTitle>
                    <CardDescription className="wrap-break-word">
                        {session.productName} ·{' '}
                        {session.sourceLabel || session.priceLabel}
                    </CardDescription>
                </div>

                <Badge variant={paymentCheckoutStatusVariants[session.status]}>
                    {paymentCheckoutStatusLabels[session.status]}
                </Badge>
            </div>
        </CardHeader>
    );
};
