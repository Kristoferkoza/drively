'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';

import { cancelPaymentSubscriptionAction } from '../lib/actions';
import { getRenewalCancelDescription } from '../lib/subscription-renewal';

interface CancelSubscriptionButtonProps {
    subscriptionUuid: string;
    accessEndsOn: string;
    disabled?: boolean;
}

export const CancelSubscriptionButton = ({
    subscriptionUuid,
    accessEndsOn,
    disabled = false,
}: CancelSubscriptionButtonProps) => {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const cancelSubscription = () => {
        setMessage('');
        setError('');

        startTransition(async () => {
            const result =
                await cancelPaymentSubscriptionAction(subscriptionUuid);
            if (!result.success) {
                setError(result.message);
                return;
            }

            setMessage(result.message);
            router.refresh();
        });
    };

    return (
        <div className="space-y-2">
            <ConfirmDialog
                variant="destructive"
                trigger={
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={disabled || isPending}
                    >
                        Anuluj odnowienie
                    </Button>
                }
                title="Wyłączyć automatyczne odnawianie?"
                description={getRenewalCancelDescription(accessEndsOn)}
                cancelLabel="Zostaw aktywną"
                confirmLabel="Wyłącz odnawianie"
                onConfirm={cancelSubscription}
            />
            {message && <p className="text-success-text text-sm">{message}</p>}
            {error && (
                <p className="text-danger-text text-sm font-bold">{error}</p>
            )}
        </div>
    );
};
