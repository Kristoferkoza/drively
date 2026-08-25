import { CheckCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { formatMoney } from '@/lib/formatters/money';

interface PayCTAProps {
    totalPrice: number;
    canProceed: boolean;
    isProcessing: boolean;
    // QA-WEB-083. Overrides the default "accept the terms" hint when the
    // button is disabled for a reason the visitor cannot fix by ticking a
    // checkbox, e.g. the school not being able to accept payments.
    blockedMessage?: string | null;
}

export const PayCTA = ({
    totalPrice,
    canProceed,
    isProcessing,
    blockedMessage = null,
}: PayCTAProps) => (
    <div className="bg-background/80 sticky bottom-0 -mx-4 border-t px-4 py-4 backdrop-blur">
        <Button
            type="submit"
            className="w-full"
            icon={CheckCircle}
            loading={isProcessing}
            disabled={!canProceed}
        >
            {isProcessing
                ? 'Przetwarzanie płatności...'
                : `Opłać i zapisz się za ${formatMoney(totalPrice)}`}
        </Button>

        {!canProceed && (
            <p className="text-muted-foreground mt-2 text-center text-xs">
                {blockedMessage ?? 'Zaakceptuj warunki, aby kontynuować'}
            </p>
        )}
    </div>
);
