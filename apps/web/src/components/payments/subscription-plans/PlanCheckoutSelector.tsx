'use client';

import { useState } from 'react';

import { CheckCircle2, CreditCard } from 'lucide-react';

import {
    PaymentCheckoutTerms,
    useCheckoutTerms,
} from '@/components/payments/checkout-button/PaymentCheckoutTerms';
import {
    getCheckoutConsents,
    getCheckoutPayload,
    getConsentSegments,
} from '@/components/payments/checkout-button/checkout-helpers';
import { useCheckoutSession } from '@/components/payments/checkout-button/use-checkout-session';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/formatters/money';
import type { PaymentPrice } from '@/lib/payments/schemas';

import { getPlanDescription } from './plan-helpers';

interface PlanCheckoutSelectorProps {
    prices: PaymentPrice[];
    buttonLabel: string;
    emptyMessage: string;
}

const preferredPriceCodes = [
    'theory-monthly',
    'premium-monthly',
    'theory-quarterly',
    'premium-yearly',
    'theory-yearly',
];

const getDefaultPriceCode = (prices: PaymentPrice[]) => {
    const preferredPrice = preferredPriceCodes
        .map((code) => prices.find((price) => price.code === code))
        .find(Boolean);

    return preferredPrice?.code ?? prices[0]?.code ?? '';
};

const getPlanBadge = (price: PaymentPrice) => {
    if (price.code.endsWith('monthly')) return 'Najpopularniejszy';
    if (price.code.endsWith('quarterly')) return 'Najlepszy balans';
    if (price.code.endsWith('yearly')) return 'Najniższy koszt';
    if (price.code.includes('14-days')) return 'Szybki start';

    return null;
};

const getPlanHighlights = (price: PaymentPrice) => {
    if (price.code.includes('premium')) {
        return ['Teoria i materiały Premium', 'Jeden dostęp do kilku modułów'];
    }
    if (price.code.includes('14-days')) {
        return ['Pełny dostęp do teorii', 'Dobry wybór na ostatnią powtórkę'];
    }
    if (price.code.endsWith('monthly')) {
        return ['Pełny dostęp do teorii', 'Wygodny start regularnej nauki'];
    }
    if (price.code.endsWith('quarterly')) {
        return ['Pełny dostęp do teorii', 'Spokojny zapas na cały kurs'];
    }
    if (price.code.endsWith('yearly')) {
        return ['Pełny dostęp do teorii', 'Najlepszy koszt w dłuższym okresie'];
    }

    return ['Pełny dostęp do teorii'];
};

const getMonthlyEquivalent = (price: PaymentPrice) => {
    if (!price.durationDays || price.durationDays < 28) return null;

    const monthlyAmount = (price.amount / price.durationDays) * 30;
    return formatMoney(monthlyAmount, {
        currency: price.currency,
        withDecimals: !Number.isInteger(monthlyAmount),
    });
};

const getPlanGridClassName = (plansCount: number) => {
    if (plansCount <= 1) return 'mx-auto max-w-md';
    if (plansCount === 2) return 'mx-auto max-w-3xl md:grid-cols-2';
    if (plansCount === 3)
        return 'mx-auto max-w-5xl md:grid-cols-2 xl:grid-cols-3';

    return 'md:grid-cols-2 xl:grid-cols-4';
};

const getCheckoutPanelClassName = (plansCount: number) => {
    if (plansCount <= 2) return 'mx-auto max-w-3xl';
    if (plansCount === 3) return 'mx-auto max-w-5xl';

    return null;
};

export const PlanCheckoutSelector = ({
    prices,
    buttonLabel,
    emptyMessage,
}: PlanCheckoutSelectorProps) => {
    const [selectedPriceCode, setSelectedPriceCode] = useState(() =>
        getDefaultPriceCode(prices),
    );
    const terms = useCheckoutTerms(selectedPriceCode);
    const [checkoutError, setError] = useState('');
    const { isCheckoutPending, startCheckout } = useCheckoutSession(
        'Nie udało się rozpocząć płatności. Spróbuj ponownie za chwilę.',
    );
    const error = checkoutError || terms.promotionError;
    const selectedPrice = prices.find(
        (price) => price.code === selectedPriceCode,
    );
    const consentSegments = getConsentSegments();
    const isPromotionPreviewDisabled =
        isCheckoutPending ||
        terms.isPreviewPending ||
        !terms.promotionCode.trim() ||
        !selectedPrice;
    const isCheckoutDisabled =
        isCheckoutPending || !selectedPrice || !terms.accepted;

    const handlePreview = () => {
        if (!selectedPrice) return;

        setError('');
        terms.previewPromotionCode(
            getCheckoutPayload({ priceCode: selectedPrice.code }),
            terms.promotionCode,
        );
    };

    const handleCheckout = () => {
        if (!selectedPrice) {
            setError('Wybierz plan, który chcesz kupić.');
            return;
        }
        if (!terms.accepted) {
            setError(
                'Zaakceptuj regulamin i zasady płatności, aby kontynuować.',
            );
            return;
        }

        setError('');
        startCheckout(
            {
                ...getCheckoutPayload({ priceCode: selectedPrice.code }),
                promotionCode: terms.promotionCode.trim() || undefined,
                acceptedConsents: getCheckoutConsents(),
            },
            setError,
        );
    };

    if (prices.length === 0) {
        return (
            <div className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
                {emptyMessage}
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div
                className={cn(
                    'grid w-full gap-3',
                    getPlanGridClassName(prices.length),
                )}
            >
                {prices.map((price) => {
                    const isSelected = selectedPriceCode === price.code;
                    const badge = getPlanBadge(price);
                    const monthlyEquivalent = getMonthlyEquivalent(price);

                    return (
                        <button
                            key={price.code}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => {
                                setSelectedPriceCode(price.code);
                                setError('');
                            }}
                            className={cn(
                                'group relative flex cursor-pointer flex-col gap-4 rounded-md border p-4 text-left transition',
                                'hover:border-primary/70 hover:bg-primary/5',
                                'focus-visible:focus-ring',
                                isSelected &&
                                    'border-primary bg-primary/5 ring-primary/15 ring-2',
                            )}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="space-y-1">
                                    <p className="text-lg font-bold">
                                        {price.label}
                                    </p>
                                    <p className="text-muted-foreground text-sm">
                                        {getPlanDescription(price)}
                                    </p>
                                </div>
                                <span
                                    className={cn(
                                        'mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border transition',
                                        isSelected
                                            ? 'border-primary bg-primary text-white'
                                            : 'border-input bg-background group-hover:border-primary/70 text-transparent',
                                    )}
                                    aria-hidden="true"
                                >
                                    <CheckCircle2 className="size-4" />
                                </span>
                            </div>

                            <div className="space-y-2">
                                <p className="text-3xl font-bold">
                                    {formatMoney(price.amount, {
                                        currency: price.currency,
                                    })}
                                </p>
                                {monthlyEquivalent && (
                                    <p className="text-muted-foreground text-xs">
                                        około {monthlyEquivalent} / mies.
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2">
                                {badge && <Badge>{badge}</Badge>}
                                <ul className="text-muted-foreground space-y-1 text-xs">
                                    {getPlanHighlights(price).map(
                                        (highlight) => (
                                            <li
                                                key={highlight}
                                                className="flex items-start gap-2"
                                            >
                                                <CheckCircle2
                                                    className="text-primary-text mt-0.5 size-3.5 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <span>{highlight}</span>
                                            </li>
                                        ),
                                    )}
                                </ul>
                            </div>
                        </button>
                    );
                })}
            </div>

            <div
                className={cn(
                    'bg-muted/20 grid w-full gap-4 rounded-md border p-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,420px)]',
                    getCheckoutPanelClassName(prices.length),
                )}
            >
                <div className="space-y-2">
                    <p className="text-sm font-bold">Wybrany plan</p>
                    {selectedPrice ? (
                        <div className="space-y-1">
                            <p className="text-xl font-bold">
                                {selectedPrice.label} ·{' '}
                                {formatMoney(selectedPrice.amount, {
                                    currency: selectedPrice.currency,
                                })}
                            </p>
                            <p className="text-muted-foreground text-sm">
                                W następnym kroku bezpiecznie przejdziesz do
                                płatności. Kod promocyjny możesz sprawdzić przed
                                zakupem.
                            </p>
                        </div>
                    ) : (
                        <p className="text-muted-foreground text-sm">
                            Zaznacz plan powyżej, aby kontynuować.
                        </p>
                    )}
                </div>

                <div className="space-y-3">
                    <PaymentCheckoutTerms
                        terms={terms}
                        segments={consentSegments}
                        isCheckoutPending={isCheckoutPending}
                        isPreviewDisabled={isPromotionPreviewDisabled}
                        onPreview={handlePreview}
                        onEdit={() => setError('')}
                    />
                    <Button
                        type="button"
                        icon={CreditCard}
                        iconPosition="end"
                        className="w-full"
                        disabled={isCheckoutDisabled}
                        onClick={handleCheckout}
                    >
                        {isCheckoutPending
                            ? 'Otwieram płatność...'
                            : buttonLabel}
                    </Button>
                    {error && (
                        <p className="text-danger-text text-sm font-bold">
                            {error}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};
