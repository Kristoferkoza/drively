import { Card, CardContent } from '@/components/ui/card';

import type {
    PaymentAccessSummary,
    PaymentProduct,
} from '@/lib/payments/schemas';

import { PremiumPlanSection } from './theory-access-card/PremiumPlanSection';
import { TheoryAccessActions } from './theory-access-card/TheoryAccessActions';
import { TheoryAccessHeader } from './theory-access-card/TheoryAccessHeader';
import { TheoryFreeLimitCard } from './theory-access-card/TheoryFreeLimitCard';
import { TheoryPlanGrid } from './theory-access-card/TheoryPlanGrid';
import {
    getPremiumPrices,
    getTheoryPrices,
} from './theory-access-card/planHelpers';

interface TheoryAccessCardProps {
    access: PaymentAccessSummary['theory'];
    products: PaymentProduct[];
}

export const TheoryAccessCard = ({
    access,
    products,
}: TheoryAccessCardProps) => {
    const theoryPrices = getTheoryPrices(products);
    const premiumPrices = getPremiumPrices(products);
    const isUnlocked = access.hasTheoryAccess;

    return (
        <Card className="overflow-hidden">
            <TheoryAccessHeader isUnlocked={isUnlocked} />

            <CardContent className="space-y-5">
                <TheoryFreeLimitCard access={access} />

                {!isUnlocked && (
                    <div className="space-y-4">
                        <TheoryPlanGrid prices={theoryPrices} />
                        <PremiumPlanSection prices={premiumPrices} />
                        <TheoryAccessActions />
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
