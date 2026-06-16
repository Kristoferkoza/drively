'use client';

import { useId, useRef, useState, useTransition } from 'react';

import { CheckCircle2, CreditCard } from 'lucide-react';

import { PaymentPromotionCodePreviewCard } from '@/components/payments/PaymentPromotionCodePreviewCard';
import { PaymentCheckoutConsent } from '@/components/payments/checkout-button/PaymentCheckoutConsent';
import { PaymentPromotionCodeField } from '@/components/payments/checkout-button/PaymentPromotionCodeField';
import {
    createCheckoutIdempotencyKey,
    getCheckoutConsents,
    getCheckoutPayload,
    getConsentDescription,
} from '@/components/payments/checkout-button/checkoutHelpers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/formatters/money';
import type {
    PaymentPrice,
    PaymentPromotionCodePreview,
} from '@/lib/payments/schemas';

import { getPlanDescription } from './planHelpers';

interface PlanCheckoutSelectorProps {
    prices: PaymentPrice[];
    buttonLabel: string;
    emptyMessage: string;
    defaultPriceCode?: string;
}

const preferredPriceCodes = [
    'theory-monthly',
    'premium-monthly',
    'theory-quarterly',
    'premium-yearly',
    'theory-yearly',
];

const getDefaultPriceCode = (
    prices: PaymentPrice[],
    defaultPriceCode?: string,
) => {
    if (
        defaultPriceCode &&
        prices.some((price) => price.code === defaultPriceCode)
    ) {
        return defaultPriceCode;
    }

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
        return [
            'Pełny dostęp do teorii',
            'Najlepszy koszt w dłuższym okresie',
        ];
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
    if (plansCount === 3) return 'mx-auto max-w-5xl md:grid-cols-2 xl:grid-cols-3';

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
    defaultPriceCode,
}: PlanCheckoutSelectorProps) => {
    const consentId = useId();
    const [selectedPriceCode, setSelectedPriceCode] = useState(() =>
        getDefaultPriceCode(prices, defaultPriceCode),
    );
    const [hasAcceptedConsents, setHasAcceptedConsents] = useState(false);
    const [promotionCode, setPromotionCode] = useState('');
    const [promotionPreview, setPromotionPreview] =
        useState<PaymentPromotionCodePreview | null>(null);
    const [error, setError] = useState('');
    const [isCheckoutPending, startCheckoutTransition] = useTransition();
    const [isPreviewPending, startPreviewTransition] = useTransition();
    const idempotencyKeyRef = useRef<string | null>(null);
    const selectedPrice = prices.find(
        (price) => price.code === selectedPriceCode,
    );
    const consentDescription = getConsentDescription();
    const promotionInputId = `${consentId}-promotion`;
    const isPromotionPreviewDisabled =
        isCheckoutPending ||
        isPreviewPending ||
        !promotionCode.trim() ||
        !selectedPrice;
    const isCheckoutDisabled =
        isCheckoutPending || !selectedPrice || !hasAcceptedConsents;

    const clearPriceBoundState = () => {
        setPromotionPreview(null);
        setError('');
        idempotencyKeyRef.current = null;
    };

    const previewPromotionCode = () => {
        const code = promotionCode.trim();
        if (!code || !selectedPrice) return;

        setError('');
        setPromotionPreview(null);
        startPreviewTransition(async () => {
            const response = await fetch(
                '/api/payments/promotion-codes/preview',
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        priceCode: selectedPrice.code,
                        code,
                    }),
                },
            );

            const data = await response.json().catch(() => null);
            if (!response.ok) {
                setError(
                    data?.message ||
                        'Nie udało się sprawdzić kodu promocyjnego.',
                );
                return;
            }

            setPromotionPreview(data as PaymentPromotionCodePreview);
        });
    };

    const startCheckout = () => {
        if (!selectedPrice) {
            setError('Wybierz plan, który chcesz kupić.');
            return;
        }
        if (!hasAcceptedConsents) {
            setError(
                'Zaakceptuj regulamin i zasady płatności, aby kontynuować.',
            );
            return;
        }

        setError('');
        const idempotencyKey =
            idempotencyKeyRef.current ?? createCheckoutIdempotencyKey();
        idempotencyKeyRef.current = idempotencyKey;

        startCheckoutTransition(async () => {
            const checkoutPayload = getCheckoutPayload({
                priceCode: selectedPrice.code,
            });
            const response = await fetch('/api/payments/checkout-sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...checkoutPayload,
                    idempotencyKey,
                    promotionCode: promotionCode.trim() || undefined,
                    acceptedConsents: getCheckoutConsents(),
                }),
            });

            const data = await response.json().catch(() => null);
            if (!response.ok || !data?.checkoutUrl) {
                idempotencyKeyRef.current = null;
                setError(
                    data?.message ||
                        'Nie udało się rozpocząć płatności. Spróbuj ponownie za chwilę.',
                );
                return;
            }

            window.location.assign(data.checkoutUrl);
        });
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
                                clearPriceBoundState();
                            }}
                            className={cn(
                                'group relative flex cursor-pointer flex-col gap-4 rounded-xl border p-4 text-left transition',
                                'hover:border-primary/70 hover:bg-primary/5',
                                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
                                isSelected &&
                                    'border-primary bg-primary/5 shadow-sm ring-2 ring-primary/15',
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
                                            : 'border-input bg-background text-transparent group-hover:border-primary/70',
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
                                                    className="text-primary mt-0.5 size-3.5 shrink-0"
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
                    'grid w-full gap-4 rounded-xl border bg-muted/20 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,420px)]',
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
                                płatności. Kod promocyjny możesz sprawdzić
                                przed zakupem.
                            </p>
                        </div>
                    ) : (
                        <p className="text-muted-foreground text-sm">
                            Zaznacz plan powyżej, aby kontynuować.
                        </p>
                    )}
                </div>

                <div className="space-y-3">
                    <PaymentCheckoutConsent
                        id={consentId}
                        checked={hasAcceptedConsents}
                        description={consentDescription}
                        onCheckedChange={(checked) => {
                            setHasAcceptedConsents(checked);
                            setError('');
                        }}
                    />
                    <PaymentPromotionCodeField
                        inputId={promotionInputId}
                        value={promotionCode}
                        disabled={isCheckoutPending}
                        isPreviewPending={isPreviewPending}
                        isPreviewDisabled={isPromotionPreviewDisabled}
                        onChange={(value) => {
                            setPromotionCode(value);
                            clearPriceBoundState();
                        }}
                        onPreview={previewPromotionCode}
                    />
                    {promotionPreview && (
                        <PaymentPromotionCodePreviewCard
                            preview={promotionPreview}
                        />
                    )}
                    <Button
                        type="button"
                        className="w-full"
                        disabled={isCheckoutDisabled}
                        onClick={startCheckout}
                    >
                        {isCheckoutPending
                            ? 'Otwieram płatność...'
                            : buttonLabel}
                        <CreditCard
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    </Button>
                    {error && (
                        <p className="text-destructive text-sm font-bold">
                            {error}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};
