import { ShieldCheck } from 'lucide-react';

import { formatDateTime } from '@/lib/formatters/date';
import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

import { PaymentSectionCard } from './PaymentSectionCard';

interface PaymentConsentsDetailsProps {
    session: PaymentCheckoutSession;
}

export const PaymentConsentsDetails = ({
    session,
}: PaymentConsentsDetailsProps) => {
    if (session.acceptedConsents.length === 0) return null;

    return (
        <PaymentSectionCard
            icon={ShieldCheck}
            title="Zgody do płatności"
            description="Zgody zaakceptowane przy zakupie dostępu cyfrowego albo subskrypcji."
        >
            {session.acceptedConsents.map((consent) => (
                <div
                    key={`${consent.consentType}-${consent.version}`}
                    className="bg-background rounded-none border p-3 text-sm"
                >
                    <p className="font-bold">{consent.label}</p>
                    <p className="text-muted-foreground">{consent.statement}</p>
                    <p className="text-muted-foreground text-xs">
                        Wersja {consent.version}
                        {consent.acceptedAt
                            ? ` · zaakceptowano ${formatDateTime(consent.acceptedAt)}`
                            : ''}
                    </p>
                </div>
            ))}
        </PaymentSectionCard>
    );
};
