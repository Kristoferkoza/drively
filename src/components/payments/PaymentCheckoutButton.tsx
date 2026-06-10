'use client';

import { useId, useRef, useState, useTransition, type ReactNode } from 'react';

import { CreditCard } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import type { PaymentPromotionCodePreview } from '@/lib/payments/schemas';

const SUBSCRIPTION_CHECKOUT_CONSENTS = [
    'TERMS_AND_CONDITIONS',
    'REFUND_POLICY',
    'DIGITAL_CONTENT_ACCESS',
    'SUBSCRIPTION_RENEWAL',
] as const;

const MATERIAL_CHECKOUT_CONSENTS = [
    'TERMS_AND_CONDITIONS',
    'REFUND_POLICY',
    'DIGITAL_CONTENT_ACCESS',
] as const;

interface PaymentCheckoutButtonProps {
    children: ReactNode;
    priceCode?: string;
    sourceType?: 'driver_zone_material';
    sourceUuid?: string;
    className?: string;
    size?: 'default' | 'sm' | 'xs';
    variant?: 'default' | 'outline' | 'secondary';
    disabled?: boolean;
    requiresConsents?: boolean;
    errorMessage?: string;
}

const getCheckoutPayload = ({
    priceCode,
    sourceType,
    sourceUuid,
}: Pick<
    PaymentCheckoutButtonProps,
    'priceCode' | 'sourceType' | 'sourceUuid'
>) => {
    if (priceCode) return { priceCode };

    return {
        sourceType,
        sourceUuid,
    };
};

const buildPromotionRestrictionLabels = (
    preview: PaymentPromotionCodePreview,
) => {
    const restrictions = preview.restrictions;
    const labels: string[] = [];

    if (restrictions.minimumAmount > 0) {
        labels.push(
            `Minimalna kwota: ${formatMoney(restrictions.minimumAmount, {
                currency: preview.currency,
            })}`,
        );
    }

    if (restrictions.appliesToPriceLabel) {
        labels.push(`Plan: ${restrictions.appliesToPriceLabel}`);
    } else if (restrictions.appliesToProductName) {
        labels.push(`Produkt: ${restrictions.appliesToProductName}`);
    } else if (restrictions.appliesToProductType) {
        labels.push(`Typ produktu: ${restrictions.appliesToProductType}`);
    }

    if (restrictions.sourceType) {
        labels.push(
            restrictions.sourceId
                ? `Źródło: ${restrictions.sourceType} / ${restrictions.sourceId}`
                : `Źródło: ${restrictions.sourceType}`,
        );
    }

    if (restrictions.endsAt) {
        labels.push(`Ważny do: ${formatDateTime(restrictions.endsAt)}`);
    }

    if (restrictions.maxRedemptionsPerUser > 0) {
        labels.push(
            `Limit na użytkownika: ${restrictions.maxRedemptionsPerUser}`,
        );
    }

    if (restrictions.maxRedemptions != null) {
        labels.push(`Limit globalny: ${restrictions.maxRedemptions}`);
    }

    return labels;
};

const createCheckoutIdempotencyKey = () => {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
        return `checkout-${crypto.randomUUID()}`;
    }

    return `checkout-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

export const PaymentCheckoutButton = ({
    children,
    priceCode,
    sourceType,
    sourceUuid,
    className,
    size = 'default',
    variant = 'default',
    disabled = false,
    requiresConsents = true,
    errorMessage = 'Nie udało się utworzyć płatności.',
}: PaymentCheckoutButtonProps) => {
    const consentId = useId();
    const [isCheckoutPending, startCheckoutTransition] = useTransition();
    const [isPreviewPending, startPreviewTransition] = useTransition();
    const [hasAcceptedConsents, setHasAcceptedConsents] = useState(false);
    const [promotionCode, setPromotionCode] = useState('');
    const [promotionPreview, setPromotionPreview] =
        useState<PaymentPromotionCodePreview | null>(null);
    const [error, setError] = useState('');
    const idempotencyKeyRef = useRef<string | null>(null);
    const isCheckoutDisabled =
        disabled ||
        isCheckoutPending ||
        (requiresConsents && !hasAcceptedConsents);
    const isPromotionPreviewDisabled =
        disabled || isPreviewPending || !promotionCode.trim();
    const consentDescription =
        sourceType === 'driver_zone_material'
            ? [
                  'Akceptuję regulamin, zasady płatności i rozpoczęcie',
                  'świadczenia dostępu cyfrowego. Wiem, że po rozpoczęciu',
                  'dostępu do materiału zwrot nie jest standardowym procesem.',
              ].join(' ')
            : [
                  'Akceptuję regulamin, zasady płatności i rozpoczęcie',
                  'świadczenia dostępu cyfrowego. Wiem, że anulowanie',
                  'subskrypcji zatrzymuje kolejne odnowienia, ale nie',
                  'skraca bieżącego opłaconego okresu.',
              ].join(' ');

    const startCheckout = () => {
        if (requiresConsents && !hasAcceptedConsents) {
            setError(
                'Zaakceptuj wymagane zgody przed przejściem do płatności.',
            );
            return;
        }

        setError('');
        const idempotencyKey =
            idempotencyKeyRef.current ?? createCheckoutIdempotencyKey();
        idempotencyKeyRef.current = idempotencyKey;

        startCheckoutTransition(async () => {
            const checkoutPayload = getCheckoutPayload({
                priceCode,
                sourceType,
                sourceUuid,
            });
            const acceptedConsents =
                sourceType === 'driver_zone_material'
                    ? MATERIAL_CHECKOUT_CONSENTS
                    : SUBSCRIPTION_CHECKOUT_CONSENTS;
            const response = await fetch('/api/payments/checkout-sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...checkoutPayload,
                    idempotencyKey,
                    promotionCode: promotionCode.trim() || undefined,
                    acceptedConsents: requiresConsents
                        ? acceptedConsents
                        : undefined,
                }),
            });

            const data = await response.json().catch(() => null);
            if (!response.ok || !data?.checkoutUrl) {
                idempotencyKeyRef.current = null;
                setError(data?.message || errorMessage);
                return;
            }

            window.location.assign(data.checkoutUrl);
        });
    };

    const previewPromotionCode = () => {
        const code = promotionCode.trim();
        if (!code) return;

        setError('');
        setPromotionPreview(null);
        startPreviewTransition(async () => {
            const checkoutPayload = getCheckoutPayload({
                priceCode,
                sourceType,
                sourceUuid,
            });
            const response = await fetch(
                '/api/payments/promotion-codes/preview',
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        ...checkoutPayload,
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

    return (
        <div className="space-y-2">
            {requiresConsents && (
                <div className="flex items-start gap-2 rounded-lg border p-3">
                    <Checkbox
                        id={consentId}
                        checked={hasAcceptedConsents}
                        onCheckedChange={(checked) => {
                            setHasAcceptedConsents(checked === true);
                            setError('');
                        }}
                    />
                    <Label
                        htmlFor={consentId}
                        className="text-muted-foreground text-xs leading-relaxed font-normal"
                    >
                        {consentDescription}
                    </Label>
                </div>
            )}
            <div className="space-y-1">
                <Label
                    htmlFor={`${consentId}-promotion`}
                    className="text-xs font-normal"
                >
                    Kod promocyjny lub bonusowy
                </Label>
                <div className="flex gap-2">
                    <Input
                        id={`${consentId}-promotion`}
                        value={promotionCode}
                        onChange={(event) => {
                            setPromotionCode(event.target.value.toUpperCase());
                            setPromotionPreview(null);
                            setError('');
                        }}
                        maxLength={40}
                        placeholder="np. THEORY20"
                        disabled={isCheckoutPending}
                    />
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPromotionPreviewDisabled}
                        onClick={previewPromotionCode}
                    >
                        {isPreviewPending ? 'Sprawdzam...' : 'Sprawdź'}
                    </Button>
                </div>
            </div>
            {promotionPreview && (
                <div className="bg-muted/30 text-muted-foreground rounded-lg border p-3 text-xs">
                    <p className="text-foreground font-bold">
                        Kod {promotionPreview.code}: {promotionPreview.name}
                    </p>
                    {promotionPreview.discountAmount > 0 && (
                        <p>
                            Rabat{' '}
                            {formatMoney(promotionPreview.discountAmount, {
                                currency: promotionPreview.currency,
                            })}
                            . Do zapłaty:{' '}
                            <span className="text-foreground font-bold">
                                {formatMoney(promotionPreview.finalAmount, {
                                    currency: promotionPreview.currency,
                                })}
                            </span>{' '}
                            zamiast{' '}
                            {formatMoney(promotionPreview.originalAmount, {
                                currency: promotionPreview.currency,
                            })}
                            .
                        </p>
                    )}
                    {promotionPreview.bonusEntitlementCode && (
                        <p>
                            Bonus: {promotionPreview.bonusEntitlementLabel}
                            {promotionPreview.bonusDurationDays
                                ? ` na ${promotionPreview.bonusDurationDays} dni`
                                : ' bez daty końca'}
                            .
                        </p>
                    )}
                    {!promotionPreview.discountAmount &&
                        !promotionPreview.bonusEntitlementCode && (
                            <p>Kod jest poprawny dla tej płatności.</p>
                        )}
                    {buildPromotionRestrictionLabels(promotionPreview).length >
                        0 && (
                        <div className="mt-2 space-y-1">
                            <p className="text-foreground font-bold">
                                Warunki kodu
                            </p>
                            <ul className="list-disc space-y-1 pl-4">
                                {buildPromotionRestrictionLabels(
                                    promotionPreview,
                                ).map((label) => (
                                    <li key={label}>{label}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
            <Button
                type="button"
                size={size}
                variant={variant}
                className={className}
                disabled={isCheckoutDisabled}
                onClick={startCheckout}
            >
                {children}
                <CreditCard className="size-4 shrink-0" aria-hidden="true" />
            </Button>
            {error && (
                <p className="text-destructive text-sm font-bold">{error}</p>
            )}
        </div>
    );
};
