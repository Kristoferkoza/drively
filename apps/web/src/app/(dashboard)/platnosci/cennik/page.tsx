import type { Metadata } from 'next';

import { BookOpen, Sparkles } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { PlanCheckoutSelector } from '@/components/payments/subscription-plans/PlanCheckoutSelector';
import {
    getPremiumPrices,
    getTheoryPrices,
} from '@/components/payments/subscription-plans/plan-helpers';

import { BRAND_NAME } from '@/lib/brand';
import { isModuleEnabled } from '@/lib/feature-flags';
import { getPaymentAccessSummary, getPaymentProducts } from '@/lib/payments';
import { paymentPricingSectionIds } from '@/lib/routes';

import { PricingSection } from './components/PricingSection';

export const metadata: Metadata = {
    title: 'Cennik',
    description: `Wybierz wygodny dostęp do nauki w ${BRAND_NAME}`,
};

const PaymentPricingPage = async () => {
    const [products, access] = await Promise.all([
        getPaymentProducts(),
        getPaymentAccessSummary(),
    ]);
    const theoryPrices = getTheoryPrices(products);
    const premiumPrices = getPremiumPrices(products);
    const premiumEnabled = isModuleEnabled('premium');

    return (
        <div className="space-y-6">
            <DashboardHeader
                title={`Cennik ${BRAND_NAME}`}
                description={
                    premiumEnabled
                        ? `Wybierz plan, który najlepiej pasuje do Twojej nauki. Możesz skupić się tylko na teorii albo wybrać Premium z dodatkowymi materiałami ${BRAND_NAME}.`
                        : 'Wybierz plan pełnego dostępu do teorii, który najlepiej pasuje do Twojej nauki.'
                }
            />

            <PricingSection
                id={paymentPricingSectionIds.theory}
                title="Pełny dostęp do teorii"
                description="Ucz się bez dziennego limitu, wracaj do błędów, korzystaj z szybkich powtórek i rób egzaminy próbne wtedy, gdy ich potrzebujesz."
                icon={BookOpen}
                isActive={access.theory.hasTheoryAccess}
                activeUntil={access.theory.theoryAccessExpiresAt}
            >
                <PlanCheckoutSelector
                    prices={theoryPrices}
                    buttonLabel="Kup dostęp do teorii"
                    emptyMessage="Nie udało się teraz wyświetlić planów teorii. Spróbuj odświeżyć stronę za chwilę."
                />
            </PricingSection>

            {premiumEnabled && (
                <PricingSection
                    id={paymentPricingSectionIds.premium}
                    title={`${BRAND_NAME} Premium`}
                    description={`Wybierz Premium, jeśli chcesz mieć teorię oraz materiały edukacyjne ${BRAND_NAME} w jednym pakiecie.`}
                    icon={Sparkles}
                    isActive={access.theory.hasPremiumAccess}
                    activeUntil={access.theory.premiumAccessExpiresAt}
                >
                    <PlanCheckoutSelector
                        prices={premiumPrices}
                        buttonLabel={`Kup ${BRAND_NAME} Premium`}
                        emptyMessage="Nie udało się teraz wyświetlić planów Premium. Spróbuj odświeżyć stronę za chwilę."
                    />
                </PricingSection>
            )}
        </div>
    );
};

export default PaymentPricingPage;
