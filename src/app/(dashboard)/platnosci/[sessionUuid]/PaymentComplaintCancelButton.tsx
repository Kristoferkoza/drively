'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

interface PaymentComplaintCancelButtonProps {
    sessionUuid: string;
    complaintUuid: string;
}

export const PaymentComplaintCancelButton = ({
    sessionUuid,
    complaintUuid,
}: PaymentComplaintCancelButtonProps) => {
    const router = useRouter();
    const [error, setError] = useState('');
    const [isPending, startTransition] = useTransition();

    const handleCancel = () => {
        setError('');
        startTransition(() => {
            void (async () => {
                const response = await fetch(
                    `/api/payments/checkout-sessions/${sessionUuid}/complaints/${complaintUuid}/cancel`,
                    { method: 'POST' },
                );
                const data = await response.json().catch(() => null);

                if (!response.ok) {
                    setError(
                        data?.message ||
                            'Nie udało się anulować zgłoszenia płatności.',
                    );
                    return;
                }

                toast.success('Zgłoszenie płatności zostało anulowane');
                router.refresh();
            })();
        });
    };

    return (
        <div className="mt-3 space-y-2">
            <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={handleCancel}
            >
                {isPending ? 'Anuluję zgłoszenie...' : 'Anuluj zgłoszenie'}
            </Button>
            {error && (
                <p className="text-destructive text-xs font-bold">{error}</p>
            )}
        </div>
    );
};
