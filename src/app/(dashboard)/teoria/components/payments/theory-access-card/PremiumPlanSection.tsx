import { Sparkles } from 'lucide-react';

import type { PaymentPrice } from '@/lib/payments/schemas';

import { TheoryPlanCard } from './TheoryPlanCard';

interface PremiumPlanSectionProps {
    prices: PaymentPrice[];
}

export const PremiumPlanSection = ({ prices }: PremiumPlanSectionProps) => {
    if (prices.length === 0) {
        return null;
    }

    return (
        <div className="rounded-lg border p-4">
            <div className="mb-4 flex items-start gap-3">
                <Sparkles
                    className="text-primary mt-0.5 size-5 shrink-0"
                    aria-hidden="true"
                />
                <div>
                    <p className="font-bold">Drively Premium</p>
                    <p className="text-muted-foreground text-sm">
                        Premium zawiera moduł teorii oraz materiały edukacyjne
                        sprzedawane przez Drively.
                    </p>
                </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                {prices.map((price) => (
                    <TheoryPlanCard
                        key={price.code}
                        price={price}
                        buttonLabel="Wybierz Premium"
                        showDescription={false}
                        variant="outline"
                    />
                ))}
            </div>
        </div>
    );
};
