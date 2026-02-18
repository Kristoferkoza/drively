import { CreditCard } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { formatPrice } from '@/utils/price';

interface PayCTAProps {
    totalPrice: number;
    canProceed: boolean;
    isProcessing: boolean;
    onPay: () => void;
}

export const PayCTA = ({
    totalPrice,
    canProceed,
    isProcessing,
    onPay,
}: PayCTAProps) => {
    return (
        <div className="bg-background/80 sticky bottom-0 -mx-4 border-t px-4 py-4 backdrop-blur">
            <Button
                className="w-full"
                onClick={onPay}
                disabled={!canProceed || isProcessing}
            >
                {isProcessing ? (
                    <>
                        <Spinner />
                        Przetwarzanie...
                    </>
                ) : (
                    <>
                        <CreditCard
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Zapłać {formatPrice(totalPrice)} zł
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
};
