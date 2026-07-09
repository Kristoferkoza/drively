import type { Metadata } from 'next';

import { BookOpen, CreditCard, Sparkles } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { PlanCheckoutSelector } from '@/components/payments/subscription-plans/PlanCheckoutSelector';
import {
    getPremiumPrices,
    getTheoryPrices,
} from '@/components/payments/subscription-plans/planHelpers';

import { getPaymentAccessSummary, getPaymentProducts } from '@/lib/payments';
import { paymentPricingSectionIds } from '@/lib/routes';

import { PricingSection } from './components/PricingSection';

export const metadata: Metadata = {
    title: 'Cennik',
    description: 'Wybierz wygodny dostęp do nauki w Drivingo',
};

const PaymentPricingPage = async () => {
    const [products, access] = await Promise.all([
        getPaymentProducts(),
        getPaymentAccessSummary(),
    ]);
    const theoryPrices = getTheoryPrices(products);
    const premiumPrices = getPremiumPrices(products);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={CreditCard}
                title="Cennik Drivingo"
                description="Wybierz plan, który najlepiej pasuje do Twojej nauki. Możesz skupić się tylko na teorii albo wybrać Premium z dodatkowymi materiałami Drivingo."
            />

            <PricingSection
                id={paymentPricingSectionIds.theory}
                title="Pełny dostęp do teorii"
                description="Ucz się bez dziennego limitu, wracaj do błędów, korzystaj z szybkich powtórek i rób egzaminy próbne wtedy, gdy ich potrzebujesz."
                icon={BookOpen}
                isActive={access.theory.hasTheoryAccess}
            >
                <PlanCheckoutSelector
                    prices={theoryPrices}
                    buttonLabel="Kup dostęp do teorii"
                    emptyMessage="Nie udało się teraz wyświetlić planów teorii. Spróbuj odświeżyć stronę za chwilę."
                />
            </PricingSection>

            <PricingSection
                id={paymentPricingSectionIds.premium}
                title="Drivingo Premium"
                description="Wybierz Premium, jeśli chcesz mieć teorię oraz materiały edukacyjne Drivingo w jednym pakiecie."
                icon={Sparkles}
                isActive={access.theory.hasPremiumAccess}
            >
                <PlanCheckoutSelector
                    prices={premiumPrices}
                    buttonLabel="Kup Drivingo Premium"
                    emptyMessage="Nie udało się teraz wyświetlić planów Premium. Spróbuj odświeżyć stronę za chwilę."
                />
            </PricingSection>
        </div>
    );
};

export default PaymentPricingPage;
