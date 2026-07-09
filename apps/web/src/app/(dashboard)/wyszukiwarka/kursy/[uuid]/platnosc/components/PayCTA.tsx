import { CheckCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { formatMoney } from '@/lib/formatters/money';

interface PayCTAProps {
    totalPrice: number;
    canProceed: boolean;
    isProcessing: boolean;
}

export const PayCTA = ({
    totalPrice,
    canProceed,
    isProcessing,
}: PayCTAProps) => (
    <div className="bg-background/80 sticky bottom-0 -mx-4 border-t px-4 py-4 backdrop-blur">
        <Button
            type="submit"
            className="w-full"
            disabled={!canProceed || isProcessing}
        >
            {isProcessing ? (
                <>
                    <Spinner />
                    Przetwarzanie płatności...
                </>
            ) : (
                <>
                    <CheckCircle
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                    Opłać i zapisz się za {formatMoney(totalPrice)}
                </>
            )}
        </Button>

        {!canProceed && (
            <p className="text-muted-foreground mt-2 text-center text-xs">
                Zaakceptuj warunki, aby kontynuować
            </p>
        )}
    </div>
);
