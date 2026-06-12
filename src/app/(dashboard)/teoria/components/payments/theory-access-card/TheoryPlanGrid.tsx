import type { PaymentPrice } from '@/lib/payments/schemas';

import { TheoryPlanCard } from './TheoryPlanCard';

interface TheoryPlanGridProps {
    prices: PaymentPrice[];
}

export const TheoryPlanGrid = ({ prices }: TheoryPlanGridProps) => (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {prices.map((price) => (
            <TheoryPlanCard key={price.code} price={price} />
        ))}
    </div>
);
