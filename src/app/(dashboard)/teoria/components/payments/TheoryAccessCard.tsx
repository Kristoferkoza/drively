'use client';

import { useState, useTransition } from 'react';

import { CheckCircle2, LockKeyhole, Sparkles } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { formatMoney } from '@/lib/formatters/money';
import type { PaymentAccessSummary, PaymentPrice, PaymentProduct } from '@/lib/payments/schemas';

interface TheoryAccessCardProps {
    access: PaymentAccessSummary['theory'];
    products: PaymentProduct[];
}

const getTheoryPrices = (products: PaymentProduct[]): PaymentPrice[] =>
    products.find((product) => product.code === 'theory-access')?.prices ?? [];

const getPremiumPrices = (products: PaymentProduct[]): PaymentPrice[] =>
    products.find((product) => product.code === 'drively-premium')?.prices ?? [];

const getPlanDescription = (price: PaymentPrice): string => {
    if (price.code === 'theory-14-days') return 'Dobry wybór na ostatni etap przed egzaminem.';
    if (price.code === 'theory-monthly') return 'Najlepszy start do regularnej nauki teorii.';
    if (price.code === 'theory-quarterly') return 'Spokojne tempo nauki przez cały kurs.';
    if (price.code === 'theory-yearly') {
        return 'Długi dostęp dla osób uczących się kilku kategorii.';
    }
    if (price.code === 'premium-monthly') return 'Teoria plus dostęp do materiałów premium.';
    return 'Najpełniejszy pakiet z teorią i materiałami premium.';
};

export const TheoryAccessCard = ({ access, products }: TheoryAccessCardProps) => {
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState('');
    const theoryPrices = getTheoryPrices(products);
    const premiumPrices = getPremiumPrices(products);
    const isUnlocked = access.hasTheoryAccess;

    const startCheckout = (priceCode: string) => {
        setError('');
        startTransition(async () => {
            const response = await fetch('/api/payments/checkout-sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ priceCode }),
            });

            const data = await response.json().catch(() => null);
            if (!response.ok || !data?.checkoutUrl) {
                setError(data?.message || 'Nie udało się utworzyć płatności.');
                return;
            }

            window.location.assign(data.checkoutUrl);
        });
    };

    return (
        <Card className="overflow-hidden">
            <CardHeader className="gap-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                        <CardTitle className="flex items-center gap-2">
                            {isUnlocked ? (
                                <CheckCircle2 className="text-primary size-5 shrink-0" />
                            ) : (
                                <LockKeyhole className="text-primary size-5 shrink-0" />
                            )}
                            Dostęp do teorii
                        </CardTitle>
                        <CardDescription>
                            Darmowo możesz wykonać 1 egzamin próbny dziennie.
                            Ćwiczenia, szybka powtórka, błędy i kolejne
                            egzaminy odblokowuje subskrypcja.
                        </CardDescription>
                    </div>

                    <Badge variant={isUnlocked ? 'success' : 'secondary'}>
                        {isUnlocked ? 'Aktywna subskrypcja' : 'Plan darmowy'}
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="space-y-5">
                <div className="rounded-lg border p-4">
                    <p className="font-bold">Dzisiejszy darmowy limit</p>
                    <p className="text-muted-foreground text-sm">
                        Pozostało:{' '}
                        {Math.min(access.freeExamAttemptsRemainingToday, 1)}/
                        {access.freeExamAttemptsPerDay} egzamin próbny.
                    </p>
                </div>

                {!isUnlocked && (
                    <div className="space-y-4">
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                            {theoryPrices.map((price) => (
                                <div
                                    key={price.code}
                                    className="flex flex-col gap-3 rounded-lg border p-4"
                                >
                                    <div className="space-y-1">
                                        <p className="font-bold">{price.label}</p>
                                        <p className="text-muted-foreground text-sm">
                                            {getPlanDescription(price)}
                                        </p>
                                    </div>
                                    <p className="text-2xl font-bold">
                                        {formatMoney(price.amount, {
                                            currency: price.currency,
                                        })}
                                    </p>
                                    <Button
                                        type="button"
                                        size="sm"
                                        disabled={isPending}
                                        onClick={() => startCheckout(price.code)}
                                    >
                                        Wybierz
                                    </Button>
                                </div>
                            ))}
                        </div>

                        {premiumPrices.length > 0 && (
                            <div className="rounded-lg border p-4">
                                <div className="mb-4 flex items-start gap-3">
                                    <Sparkles className="text-primary mt-0.5 size-5 shrink-0" />
                                    <div>
                                        <p className="font-bold">Drively Premium</p>
                                        <p className="text-muted-foreground text-sm">
                                            Premium zawiera moduł teorii oraz materiały
                                            edukacyjne sprzedawane przez Drively.
                                        </p>
                                    </div>
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    {premiumPrices.map((price) => (
                                        <div
                                            key={price.code}
                                            className="flex flex-col gap-3 rounded-lg border p-4"
                                        >
                                            <p className="font-bold">{price.label}</p>
                                            <p className="text-2xl font-bold">
                                                {formatMoney(price.amount, {
                                                    currency: price.currency,
                                                })}
                                            </p>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                disabled={isPending}
                                                onClick={() => startCheckout(price.code)}
                                            >
                                                Wybierz Premium
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {error && (
                            <p className="text-destructive text-sm font-bold">
                                {error}
                            </p>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
