import type { Metadata } from 'next';
import Link from 'next/link';

import { BookOpen, CreditCard, Sparkles } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { PlanCheckoutSelector } from '@/components/payments/subscription-plans/PlanCheckoutSelector';
import {
    getPremiumPrices,
    getTheoryPrices,
} from '@/components/payments/subscription-plans/planHelpers';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { getPaymentAccessSummary, getPaymentProducts } from '@/lib/payments';
import { paymentPricingSectionIds, theoryRoutes } from '@/lib/routes';

import { PricingSection } from './components/PricingSection';

export const metadata: Metadata = {
    title: 'Cennik',
    description: 'Wybierz plan dostępu do teorii albo Drively Premium',
};

export default async function PaymentPricingPage() {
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
                title="Cennik Drively"
                description="W jednym miejscu wybierzesz subskrypcję teorii, Drively Premium i przyszłe płatne moduły."
            />

            <Card variant="summary">
                <CardContent className="space-y-4 p-4 sm:p-6">
                    <div className="space-y-1">
                        <p className="text-lg font-bold">
                            Wybierz zakres dostępu
                        </p>
                        <p className="text-muted-foreground text-sm">
                            Teoria pozostaje miejscem nauki i postępów, a
                            płatności obsługujemy tutaj. Linki z paywalli
                            prowadzą bezpośrednio do odpowiedniej sekcji
                            cennika.
                        </p>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                        <Button asChild className="w-full sm:w-auto">
                            <Link href={`#${paymentPricingSectionIds.theory}`}>
                                Subskrypcja teorii
                            </Link>
                        </Button>
                        <Button
                            asChild
                            variant="outline"
                            className="w-full sm:w-auto"
                        >
                            <Link href={`#${paymentPricingSectionIds.premium}`}>
                                Drively Premium
                            </Link>
                        </Button>
                        <Button
                            asChild
                            variant="outline"
                            className="w-full sm:w-auto"
                        >
                            <Link href={theoryRoutes.dashboard.format()}>
                                Wróć do teorii
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <PricingSection
                id={paymentPricingSectionIds.theory}
                title="Subskrypcja teorii"
                description="Odblokowuje ćwiczenia, szybkie powtórki, listę błędów i kolejne egzaminy próbne ponad darmowy dzienny limit."
                icon={BookOpen}
                isActive={access.theory.hasTheoryAccess}
            >
                <PlanCheckoutSelector
                    prices={theoryPrices}
                    buttonLabel="Przejdź do płatności"
                    emptyMessage="Nie udało się pobrać planów teorii. Spróbuj ponownie później."
                />
            </PricingSection>

            <PricingSection
                id={paymentPricingSectionIds.premium}
                title="Drively Premium"
                description="Łączy moduł teorii z materiałami edukacyjnymi sprzedawanymi przez Drively. To najlepszy wybór, jeśli chcesz korzystać z kilku płatnych modułów."
                icon={Sparkles}
                isActive={access.theory.hasPremiumAccess}
            >
                <PlanCheckoutSelector
                    prices={premiumPrices}
                    buttonLabel="Wybierz Premium"
                    emptyMessage="Nie udało się pobrać planów Premium. Spróbuj ponownie później."
                />
            </PricingSection>
        </div>
    );
}
