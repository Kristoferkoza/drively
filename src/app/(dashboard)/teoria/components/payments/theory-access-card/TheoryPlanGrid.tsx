import type { PaymentPrice } from '@/lib/payments/schemas';

import { PlanCheckoutSelector } from './PlanCheckoutSelector';

interface TheoryPlanGridProps {
    prices: PaymentPrice[];
}

export const TheoryPlanGrid = ({ prices }: TheoryPlanGridProps) => (
    <PlanCheckoutSelector
        prices={prices}
        buttonLabel="Przejdź do płatności"
        emptyMessage="Nie udało się pobrać planów teorii. Spróbuj ponownie później."
    />
);
