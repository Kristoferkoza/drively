'use client';

import { useState } from 'react';

import { CheckCircle2, CreditCard } from 'lucide-react';

import {
    PaymentCheckoutTerms,
    useCheckoutTerms,
} from '@/components/payments/checkout-button/PaymentCheckoutTerms';
import {
    getCheckoutConsents,
    getConsentSegments,
} from '@/components/payments/checkout-button/checkout-helpers';
import { useCheckoutSession } from '@/components/payments/checkout-button/use-checkout-session';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/formatters/money';
import type { PaymentPrice } from '@/lib/payments/schemas';

import { getDefaultPriceCode, getPlanPresentation } from './plan-helpers';

interface PlanCheckoutSelectorProps {
    prices: PaymentPrice[];
    buttonLabel: string;
    emptyMessage: string;
}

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
            { priceCode: selectedPrice.code },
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
                priceCode: selectedPrice.code,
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
                    const plan = getPlanPresentation(price);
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
                                    {plan && (
                                        <p className="text-muted-foreground text-sm">
                                            {plan.description}
                                        </p>
                                    )}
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

                            {plan && (
                                <div className="space-y-2">
                                    {plan.badge && <Badge>{plan.badge}</Badge>}
                                    <ul className="text-muted-foreground space-y-1 text-xs">
                                        {plan.highlights.map((highlight) => (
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
                                        ))}
                                    </ul>
                                </div>
                            )}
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
