'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import type { PaymentPromotionRedemption } from '@/lib/payments/schemas';

const REDEMPTION_STATUS_LABELS: Record<
    PaymentPromotionRedemption['status'],
    string
> = {
    APPLIED: 'Zastosowany',
    REDEEMED: 'Wykorzystany',
    CANCELLED: 'Anulowany',
};

export const PromotionCodeRedeemCard = () => {
    const router = useRouter();
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [redemption, setRedemption] =
        useState<PaymentPromotionRedemption | null>(null);
    const [isPending, startTransition] = useTransition();

    const redeemCode = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const normalizedCode = code.trim().toUpperCase();
        if (!normalizedCode) {
            setError('Podaj kod promocyjny.');
            setMessage('');
            setRedemption(null);
            return;
        }

        setError('');
        setMessage('');
        setRedemption(null);

        startTransition(async () => {
            const response = await fetch(
                '/api/payments/promotion-codes/redeem',
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ code: normalizedCode }),
                },
            );
            const data = await response.json().catch(() => null);

            if (!response.ok) {
                setError(
                    data?.message ??
                        'Nie udało się wykorzystać kodu promocyjnego.',
                );
                return;
            }

            const nextRedemption = data as PaymentPromotionRedemption;
            setRedemption(nextRedemption);
            setMessage(
                nextRedemption.bonusEntitlementUuid
                    ? 'Kod został wykorzystany, a bonusowy dostęp został nadany.'
                    : 'Kod został wykorzystany.',
            );
            setCode('');
            router.refresh();
        });
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Kod promocyjny</CardTitle>
                <CardDescription>
                    Wykorzystaj kod bonusowy, który nadaje dostęp bez tworzenia
                    płatności, na przykład kilka dni Premium albo teorii.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form method="post" className="space-y-3" onSubmit={redeemCode}>
                    <div className="space-y-1">
                        <Label htmlFor="profile-promotion-code">
                            Kod promocyjny lub bonusowy
                        </Label>
                        <Input
                            id="profile-promotion-code"
                            value={code}
                            onChange={(event) => {
                                setCode(event.target.value.toUpperCase());
                                setError('');
                                setMessage('');
                            }}
                            maxLength={40}
                            placeholder="np. PREMIUM3"
                            disabled={isPending}
                        />
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <Button
                            type="submit"
                            variant="outline"
                            disabled={isPending || !code.trim()}
                        >
                            Wykorzystaj kod
                        </Button>
                        <p className="text-muted-foreground text-xs">
                            Rabaty do płatności wpiszesz bezpośrednio przy
                            zakupie produktu albo kursu.
                        </p>
                    </div>
                    {message && (
                        <p className="text-success-text text-sm">{message}</p>
                    )}
                    {error && (
                        <p className="text-danger-text text-sm font-bold">
                            {error}
                        </p>
                    )}
                    {redemption && (
                        <div className="rounded-lg border p-3 text-sm">
                            <p className="font-bold">
                                {redemption.promotionName}
                            </p>
                            <p className="text-muted-foreground">
                                Status:{' '}
                                {REDEMPTION_STATUS_LABELS[redemption.status] ??
                                    redemption.status}{' '}
                                · kod: {redemption.promotionCode}
                            </p>
                        </div>
                    )}
                </form>
            </CardContent>
        </Card>
    );
};
